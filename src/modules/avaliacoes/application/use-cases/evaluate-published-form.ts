import { computeEvaluationResult, type ScoreAnswer } from '../../domain/scoring';
import type { PublishedEvaluationSnapshot } from '../../domain/types';
import type { EvaluatePublishedFormCommand, EvaluatePublishedFormResult } from '../dto/evaluate-published-form';
import type { PublishedEvaluationSnapshotReader } from '../ports/published-snapshot-reader';

type ScopedAnswer = ScoreAnswer & { dimensionId?: string };
type Scope = Pick<PublishedEvaluationSnapshot, 'questions' | 'resultBands'>;

function isAnswerId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 200;
}

function isScopedAnswer(value: unknown): value is ScopedAnswer {
  if (!value || typeof value !== 'object') return false;
  const answer = value as Record<string, unknown>;
  return isAnswerId(answer.questionId) && isAnswerId(answer.optionId)
    && (!Object.hasOwn(answer, 'dimensionId') || isAnswerId(answer.dimensionId));
}

function evaluateScope(scope: Scope, answers: readonly ScoreAnswer[], resultDisplay?: PublishedEvaluationSnapshot['resultDisplay']) {
  if (answers.length !== scope.questions.length) throw new Error('SCORE_INCOMPLETE_ANSWERS');
  const questionsById = new Map(scope.questions.map((question) => [question.id, question]));
  const seen = new Set<string>();
  for (const { questionId, optionId } of answers) {
    const question = questionsById.get(questionId);
    if (seen.has(questionId) || !question?.options.some((option) => option.id === optionId)) {
      throw new Error('SCORE_INVALID_ANSWER');
    }
    seen.add(questionId);
  }
  return computeEvaluationResult({ ...scope, resultDisplay }, answers);
}

export function createEvaluatePublishedForm(reader: PublishedEvaluationSnapshotReader) {
  return async function evaluate(command: EvaluatePublishedFormCommand): Promise<EvaluatePublishedFormResult> {
    const { catalogKey, publishedRevision, answers } = command;
    if (!isAnswerId(catalogKey) || typeof publishedRevision !== 'number' || !Number.isSafeInteger(publishedRevision)
      || publishedRevision < 0 || !Array.isArray(answers) || !answers.every(isScopedAnswer)) {
      throw new Error('EVALUATION_INVALID_REQUEST');
    }

    const snapshot = await reader.read(catalogKey);
    if (snapshot.publishedRevision !== publishedRevision) throw new Error('EVALUATION_REVISION_CONFLICT');

    const dimensions = snapshot.dimensions;
    if (!dimensions?.length) {
      if (answers.some(({ dimensionId }) => dimensionId !== undefined)) throw new Error('SCORE_INVALID_ANSWER');
      return { publishedRevision, ...evaluateScope(snapshot, answers, snapshot.resultDisplay) };
    }

    const knownDimensionIds = new Set(dimensions.map(({ id }) => id));
    if (knownDimensionIds.size !== dimensions.length) throw new Error('EVALUATION_INVALID_REQUEST');

    const answersByDomain = new Map<string | undefined, ScoreAnswer[]>();
    for (const { dimensionId, questionId, optionId } of answers) {
      if (dimensionId !== undefined && !knownDimensionIds.has(dimensionId)) throw new Error('SCORE_INVALID_ANSWER');
      const group = answersByDomain.get(dimensionId);
      if (group) group.push({ questionId, optionId });
      else answersByDomain.set(dimensionId, [{ questionId, optionId }]);
    }

    const legacyAnswers = answersByDomain.get(undefined) ?? [];
    const general = snapshot.questions.length || legacyAnswers.length ? evaluateScope(snapshot, legacyAnswers, snapshot.resultDisplay) : null;
    const domainResults = dimensions.map((dimension) => {
      const { id, name, description } = dimension;
      return { id, name, description, ...evaluateScope(dimension, answersByDomain.get(id) ?? [], snapshot.resultDisplay) };
    });
    return { publishedRevision, general, dimensions: domainResults, ...(general ?? {}) };
  };
}
