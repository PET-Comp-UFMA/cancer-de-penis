export type ResultDisplay = 'interpretation' | 'score';

export function getResultDisplay(value: ResultDisplay | undefined): ResultDisplay {
  return value ?? 'interpretation';
}

export function exportResultDisplay(value: ResultDisplay | undefined): { resultDisplay?: ResultDisplay } {
  return value === undefined ? {} : { resultDisplay: value };
}
