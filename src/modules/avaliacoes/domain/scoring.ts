import type { EvaluationSnapshotResultBand } from './types';
import { compareResultBandBounds, continuousResultBands, resultBandBoundsComplete } from '../../../shared/lib/result-bands';
import { evaluateScoreScale, scoreScaleAvailable, scoreScaleRange } from '../../../shared/lib/score-scale';
import { evaluateRawScoreScale, rawScoreScaleAvailable } from '../../../shared/lib/score-scale';
import { getResultDisplay, type ResultDisplay } from '../../../shared/lib/result-display';

type ScoringQuestion = { id: string; options?: readonly { id: string; score: number | null }[] };
type ScoringBand = EvaluationSnapshotResultBand;
type ScoringForm = { questions: readonly ScoringQuestion[]; resultBands: readonly ScoringBand[]; resultDisplay?: ResultDisplay };
export type ScoreAnswer = { questionId: string; optionId: string };
export type ScoreResult = {
  score: number;
  band: EvaluationSnapshotResultBand;
  /** JS approximation for display; band classification compares the exact fraction. */
  percentage: number;
};
export type RawScoreResult = { resultDisplay: 'score'; score: number; minScore: number; maxScore: number; questionCount: number };
export type EvaluationScoreResult = ScoreResult | RawScoreResult;

function questionOptions(question: ScoringQuestion) { return question.options ?? []; }
function questionScores(form: Pick<ScoringForm, 'questions'>) {
  return form.questions.map((question) => questionOptions(question).map((option) => option.score));
}
function structurallyValidBands(bands: readonly ScoringBand[]): boolean {
  return resultBandBoundsComplete(continuousResultBands(bands));
}

export function isScorable(form: ScoringForm): boolean;
export function isScorable(form: ScoringForm, resultDisplay: ResultDisplay): boolean;
export function isScorable(form: ScoringForm, resultDisplay?: ResultDisplay | number): boolean {
  const display = getResultDisplay(typeof resultDisplay === 'number' ? form.resultDisplay : (resultDisplay ?? form.resultDisplay));
  return (display === 'score' ? rawScoreScaleAvailable(questionScores(form)) : scoreScaleAvailable(questionScores(form)))
    && (display === 'score' || structurallyValidBands(form.resultBands));
}

export function computeScore(form: ScoringForm, answers: readonly ScoreAnswer[]): ScoreResult {
  if (!isScorable({ ...form, resultDisplay: 'interpretation' })) throw new Error('SCORE_NOT_AVAILABLE');
  if (answers.length !== form.questions.length) throw new Error('SCORE_INCOMPLETE_ANSWERS');
  const selectedScores: number[] = [];
  for (const question of form.questions) {
    const answer = answers.find((candidate) => candidate.questionId === question.id);
    if (!answer) throw new Error('SCORE_INCOMPLETE_ANSWERS');
    const option = questionOptions(question).find((candidate) => candidate.id === answer.optionId);
    if (!option) throw new Error('SCORE_INVALID_ANSWER');
    selectedScores.push(option.score as number);
  }
  const { score, percentage, compareCutoff } = evaluateScoreScale(questionScores(form), selectedScores);
  return { score, percentage, band: resolveBandWithComparator(form.resultBands, compareCutoff) };
}

export function computeEvaluationResult(form: ScoringForm, answers: readonly ScoreAnswer[], resultDisplay?: ResultDisplay): EvaluationScoreResult {
  const display = getResultDisplay(resultDisplay ?? form.resultDisplay);
  if (display === 'interpretation') return computeScore(form, answers);
  if (!isScorable(form, 'score')) throw new Error('SCORE_NOT_AVAILABLE');
  if (answers.length !== form.questions.length) throw new Error('SCORE_INCOMPLETE_ANSWERS');
  const selectedScores: number[] = [];
  for (const question of form.questions) {
    const answer = answers.find((candidate) => candidate.questionId === question.id);
    if (!answer) throw new Error('SCORE_INCOMPLETE_ANSWERS');
    const option = questionOptions(question).find((candidate) => candidate.id === answer.optionId);
    if (!option) throw new Error('SCORE_INVALID_ANSWER');
    selectedScores.push(option.score as number);
  }
  return { resultDisplay: 'score', ...evaluateRawScoreScale(questionScores(form), selectedScores) };
}

export function producibleScoreRange(form: Pick<ScoringForm, 'questions'>): { min: number; max: number } {
  return scoreScaleRange(questionScores(form));
}

export function scoreToPercentage(form: Pick<ScoringForm, 'questions'>, score: number): number {
  return evaluateScoreScale(questionScores(form), [score]).percentage;
}

export function resolveBand(bands: readonly ScoringBand[], percentage: number): ScoringBand {
  return resolveBandWithComparator(bands, (cutoff) => percentage - cutoff);
}

function resolveBandWithComparator(bands: readonly ScoringBand[], compareCutoff: (cutoff: number) => number): ScoringBand {
  const normalized = continuousResultBands(bands);
  if (resultBandBoundsComplete(normalized)) {
    const ordered = [...normalized].sort(compareResultBandBounds);
    const match = ordered.find((band, index) => compareCutoff(band.maxScore as number) <= 0
      && (index === 0 ? compareCutoff(band.minScore as number) >= 0 : compareCutoff(band.minScore as number) > 0));
    if (!match) throw new Error('SCORE_NO_MATCHING_BAND');
    return match;
  }
  const matches = bands.filter((band) => band.minScore !== null && band.maxScore !== null
    && compareCutoff(band.minScore) >= 0 && compareCutoff(band.maxScore) <= 0);
  if (matches.length === 0) throw new Error('SCORE_NO_MATCHING_BAND');
  if (matches.length > 1) throw new Error('SCORE_AMBIGUOUS_BAND');
  return matches[0];
}
