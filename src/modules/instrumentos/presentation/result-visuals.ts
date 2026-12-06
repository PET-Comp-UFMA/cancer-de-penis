export type GaugeValue = {
  percentage: number;
  angle: number;
};

export type BandAppearance = {
  fill: string;
  background: string;
  border: string;
};

const BAND_APPEARANCES: Record<'low' | 'medium' | 'high' | 'neutral', BandAppearance> = {
  low: { fill: '#015D67', background: '#CAF0C1', border: '#87E4D8' },
  medium: { fill: '#FFEE8D', background: '#FFEE8D', border: '#B49B21' },
  high: { fill: '#FF535B', background: '#FF9496', border: '#D53B43' },
  neutral: { fill: '#667085', background: '#F1F4F5', border: '#D9E1E3' },
};

export function getGaugeValue(value: number): GaugeValue {
  const percentage = Number.isFinite(value) ? Math.round(Math.max(0, Math.min(100, value))) : 0;

  return { percentage, angle: percentage * 1.8 };
}

export function getBandAppearance(label: string): BandAppearance {
  const normalized = label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');

  if (/\bbaix[oa]\b/.test(normalized)) return BAND_APPEARANCES.low;
  if (/\bmedi[oa]\b/.test(normalized)) return BAND_APPEARANCES.medium;
  if (/\balt[oa]\b/.test(normalized)) return BAND_APPEARANCES.high;

  return BAND_APPEARANCES.neutral;
}
