export type ResultDisplay = 'interpretation' | 'score';

export function getResultDisplay(value: ResultDisplay | undefined): ResultDisplay {
  return value ?? 'interpretation';
}
