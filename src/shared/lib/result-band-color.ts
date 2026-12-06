export const RESULT_BAND_COLORS = {
  low: '#015D67',
  medium: '#FFEE8D',
  high: '#FF535B',
  neutral: '#667085',
} as const;

export function isResultBandColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);
}

export function getDefaultResultBandColor(label: string): string {
  const normalized = label.trim().toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/\bbaix[oa]\b/.test(normalized)) return RESULT_BAND_COLORS.low;
  if (/\bmedi[oa]\b/.test(normalized)) return RESULT_BAND_COLORS.medium;
  if (/\balt[oa]\b/.test(normalized)) return RESULT_BAND_COLORS.high;
  return RESULT_BAND_COLORS.neutral;
}
