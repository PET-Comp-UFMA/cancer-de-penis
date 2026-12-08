import type { FormDefinition } from './types';
import { resultBandBoundsComplete } from '@/shared/lib/result-bands';
import { rawScoreScaleAvailable, scoreScaleAvailable } from '@/shared/lib/score-scale';
import { getResultDisplay, type ResultDisplay } from '@/shared/lib/result-display';

// Shared by the server (definition_state, publish gate) and the editor
// (step checkmarks, publish button), so both always agree on "publishable".

export function questionsComplete(definition: Pick<FormDefinition, 'questions'>, resultDisplay?: ResultDisplay): boolean {
  return definition.questions.length > 0
    && definition.questions.every((question) => {
      const minimum = question.type === 'likert' ? 3 : 2;
      return question.prompt.trim().length > 0
        && question.alternatives.length >= minimum
        && question.alternatives.every((alternative) => alternative.label.trim().length > 0
          && alternative.score !== null
          && Number.isFinite(alternative.score));
    })
    && (getResultDisplay(resultDisplay) === 'score'
      ? rawScoreScaleAvailable(definition.questions.map((question) => question.alternatives.map((alternative) => alternative.score)))
      : scoreScaleAvailable(definition.questions.map((question) => question.alternatives.map((alternative) => alternative.score))));
}

// Integer cutoffs partition the full real-valued percentage scale:
// [0, first cutoff], (first cutoff, next cutoff], ..., (last cutoff, 100].
export function resultBandsComplete(definition: Pick<FormDefinition, 'resultBands'>): boolean {
  const bands = definition.resultBands;
  return bands.every((band) => band.risk.trim().length > 0)
    && resultBandBoundsComplete(bands);
}

function scopeComplete(
  questions: FormDefinition['questions'],
  resultBands: FormDefinition['resultBands'],
  resultDisplay?: ResultDisplay,
): boolean {
  return questions.length > 0
    && questionsComplete({ questions }, resultDisplay)
    && (getResultDisplay(resultDisplay) === 'score' || resultBandsComplete({ resultBands }));
}

export function definitionState(definition: FormDefinition): 'incomplete' | 'complete' {
  const dimensions = definition.dimensions ?? [];
  const generalIsEmpty = definition.questions.length === 0;
  const generalComplete = generalIsEmpty || scopeComplete(definition.questions, definition.resultBands, definition.resultDisplay);
  const dimensionsComplete = dimensions.length > 0 && dimensions.every((dimension) => dimension.name.trim().length > 0
    && scopeComplete(dimension.questions, dimension.resultBands, definition.resultDisplay));
  const hasScorableScope = dimensions.length > 0 ? dimensionsComplete : scopeComplete(definition.questions, definition.resultBands, definition.resultDisplay);
  return definition.title.trim().length > 0 && generalComplete && hasScorableScope
    ? 'complete'
    : 'incomplete';
}
