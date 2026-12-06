import { getDefaultResultBandColor, isResultBandColor, RESULT_BAND_COLORS } from '@/shared/lib/result-band-color';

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
  low: { fill: RESULT_BAND_COLORS.low, background: '#CAF0C1', border: '#87E4D8' },
  medium: { fill: RESULT_BAND_COLORS.medium, background: '#FFEE8D', border: '#B49B21' },
  high: { fill: RESULT_BAND_COLORS.high, background: '#FF9496', border: '#D53B43' },
  neutral: { fill: RESULT_BAND_COLORS.neutral, background: '#F1F4F5', border: '#D9E1E3' },
};

export function getGaugeValue(value: number): GaugeValue {
  const percentage = Number.isFinite(value) ? Math.round(Math.max(0, Math.min(100, value))) : 0;

  return { percentage, angle: percentage * 1.8 };
}

export function getBandAppearance(label: string, color?: string): BandAppearance {
  if (isResultBandColor(color)) {
    const fill = color.toUpperCase();
    const standard = Object.values(BAND_APPEARANCES).find((appearance) => appearance.fill === fill);
    if (standard) return standard;
    // A pale background keeps the interpretation readable with any selected color.
    const channels = [1, 3, 5].map((start) => parseInt(fill.slice(start, start + 2), 16));
    const background = `#${channels.map((channel) => Math.round(channel * 0.15 + 255 * 0.85).toString(16).padStart(2, '0')).join('')}`;
    return { fill, background, border: fill };
  }
  return Object.values(BAND_APPEARANCES).find((appearance) => appearance.fill === getDefaultResultBandColor(label)) ?? BAND_APPEARANCES.neutral;
}
