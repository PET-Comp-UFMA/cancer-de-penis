import { compareResultBandBounds, continuousResultBands, resultBandBoundsComplete } from '@/shared/lib/result-bands';
import type { FormDefinition, FormResultBand } from './types';

// Compatibility belongs to stored-definition reads, never to new command validation.
// Keep every upper cutoff and the editorial content; only the old inclusive lower
// bounds are moved to the preceding cutoff so decimal results have no gaps.
export function normalizeStoredFormResultBands(definition: FormDefinition): FormDefinition {
  if (definition.resultDisplay === 'score') return definition;
  const normalize = (bands: FormResultBand[]) => {
    const continuous = continuousResultBands(bands);
    return resultBandBoundsComplete(continuous)
      ? continuous.sort(compareResultBandBounds)
      : continuous;
  };
  return {
    ...definition,
    resultBands: definition.questions.length === 0 && definition.dimensions?.length ? definition.resultBands : normalize(definition.resultBands),
    ...(definition.dimensions === undefined ? {} : {
      dimensions: definition.dimensions.map((dimension) => ({
        ...dimension, resultBands: normalize(dimension.resultBands),
      })),
    }),
  };
}
