import type { FormDefinition } from '../domain/types';

export type BandColorDraft = { scopeId: string; bandId: string; color: string };

// Run only when committing a picker value or saving, rather than on every drag event.
export function applyBandColorDrafts(definition: FormDefinition, drafts: Iterable<BandColorDraft>): FormDefinition {
  let next = definition;
  for (const draft of drafts) {
    const scope = draft.scopeId ? next.dimensions?.find(({ id }) => id === draft.scopeId) : next;
    const band = scope?.resultBands.find(({ id }) => id === draft.bandId);
    if (!scope || !band || band.color === draft.color) continue;
    const resultBands = scope.resultBands.map((item) => item.id === draft.bandId ? { ...item, color: draft.color } : item);
    next = draft.scopeId
      ? { ...next, dimensions: next.dimensions?.map((domain) => domain.id === draft.scopeId ? { ...domain, resultBands } : domain) }
      : { ...next, resultBands };
  }
  return next;
}
