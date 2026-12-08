import type { FormResultBand } from "../domain/types";

export type ResultBandFactory = () => FormResultBand;

/** Keeps the editor's band boundaries continuous without inventing a cut. */
export function synchronizeResultBandLimits(bands: FormResultBand[]): FormResultBand[] {
  if (bands.length === 0) return [];
  return bands.map((band, index) => ({
    ...band,
    minScore: index === 0 ? 0 : bands[index - 1].maxScore,
    maxScore: index === bands.length - 1 ? 100 : band.maxScore,
  }));
}

export function addResultBand(bands: FormResultBand[], createBand: ResultBandFactory): FormResultBand[] {
  const next = [...bands];
  if (next.length === 0) {
    next.push(createBand());
  } else if (next.length === 1) {
    next[0] = { ...next[0], maxScore: null };
    next.push(createBand());
  } else {
    next.splice(next.length - 1, 0, { ...createBand(), maxScore: null });
  }
  return synchronizeResultBandLimits(next);
}

export function removeResultBand(bands: FormResultBand[], bandId: string): FormResultBand[] {
  return synchronizeResultBandLimits(bands.filter((band) => band.id !== bandId));
}

export function updateResultBandMax(
  bands: FormResultBand[],
  bandId: string,
  maxScore: number | null,
): FormResultBand[] {
  const index = bands.findIndex((band) => band.id === bandId);
  if (index < 0 || index === bands.length - 1) return bands;
  return synchronizeResultBandLimits(bands.map((band, bandIndex) => (
    bandIndex === index ? { ...band, maxScore } : band
  )));
}
