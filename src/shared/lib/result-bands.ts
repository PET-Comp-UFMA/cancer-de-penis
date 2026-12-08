type ResultBandBounds = { minScore: number | null; maxScore: number | null };

export function compareResultBandBounds(a: ResultBandBounds, b: ResultBandBounds): number {
  return (a.minScore as number) - (b.minScore as number)
    || (a.maxScore as number) - (b.maxScore as number);
}

function completeLegacyBounds<T extends ResultBandBounds>(bands: readonly T[]): boolean {
  if (bands.length === 0) return false;
  const ordered = [...bands].sort(compareResultBandBounds);
  if (!ordered.every((band) => Number.isInteger(band.minScore) && Number.isInteger(band.maxScore))) return false;
  if (ordered[0].minScore !== 0 || ordered[ordered.length - 1].maxScore !== 100) return false;
  return ordered.every((band, index) => {
    if (band.minScore === null || band.maxScore === null || band.minScore > band.maxScore) return false;
    const next = ordered[index + 1];
    return !next || band.maxScore + 1 === next.minScore;
  });
}

export function continuousResultBands<T extends ResultBandBounds>(bands: readonly T[]): T[] {
  const copy = [...bands];
  if (!completeLegacyBounds(copy)) return copy;
  const ordered = [...copy].sort(compareResultBandBounds);
  const converted = new Map<T, T>();
  ordered.forEach((band, index) => converted.set(band, {
    ...band,
    minScore: index === 0 ? 0 : ordered[index - 1].maxScore,
  }));
  return copy.map((band) => converted.get(band) as T);
}

export function resultBandBoundsComplete(bands: readonly ResultBandBounds[]): boolean {
  if (bands.length === 0) return false;
  const ordered = [...bands].sort(compareResultBandBounds);
  if (!ordered.every((band, index) => band.minScore !== null && band.maxScore !== null
    && Number.isInteger(band.minScore) && Number.isInteger(band.maxScore)
    && (index === 0 && ordered.length > 1 && band.minScore === 0 && band.maxScore === 0
      || band.minScore < band.maxScore))) return false;
  if (ordered[0].minScore !== 0 || ordered[ordered.length - 1].maxScore !== 100) return false;
  return ordered.every((band, index) => {
    const next = ordered[index + 1];
    return !next || band.maxScore === next.minScore;
  });
}
