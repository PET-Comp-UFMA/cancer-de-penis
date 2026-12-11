type QuestionScores = readonly (readonly (number | null)[])[];
type Decimal = { coefficient: bigint; exponent: number };
type ExactScale = { min: bigint; max: bigint; score: bigint; exponent: number };

const ZERO = BigInt(0);
const TEN = BigInt(10);
const HUNDRED = BigInt(100);

function powerOfTen(exponent: number): bigint {
  return TEN ** BigInt(exponent);
}

function decimal(value: number | null): Decimal {
  if (value === null || !Number.isFinite(value)) throw new Error('SCORE_NOT_AVAILABLE');
  const [mantissa, exponent = '0'] = value.toString().split('e');
  const fractionalDigits = mantissa.includes('.') ? mantissa.length - mantissa.indexOf('.') - 1 : 0;
  return { coefficient: BigInt(mantissa.replace('.', '')), exponent: Number(exponent) - fractionalDigits };
}

function scaledNumber(value: bigint, exponent: number): number {
  const result = Number(`${value}e${exponent}`);
  if (!Number.isFinite(result)) throw new Error('SCORE_NOT_AVAILABLE');
  return result;
}

function exactScale(questionScores: QuestionScores, selectedScores: readonly number[] = []): ExactScale {
  if (questionScores.length === 0 || questionScores.some((options) => options.length === 0)) {
    throw new Error('SCORE_NOT_AVAILABLE');
  }
  let exponent = 0;
  const parse = (value: number | null) => {
    const parsed = decimal(value);
    exponent = Math.min(exponent, parsed.exponent);
    return parsed;
  };
  const questions = questionScores.map((options) => options.map(parse));
  const selected = selectedScores.map(parse);
  const align = (value: Decimal) => value.coefficient * powerOfTen(value.exponent - exponent);
  let min = ZERO;
  let max = ZERO;
  for (const options of questions) {
    const first = align(options[0]);
    let lower = first;
    let upper = first;
    for (const option of options.slice(1)) {
      const value = align(option);
      if (value < lower) lower = value;
      if (value > upper) upper = value;
    }
    min += lower;
    max += upper;
  }
  const score = selected.reduce((total, value) => total + align(value), ZERO);
  scaledNumber(min, exponent);
  scaledNumber(max, exponent);
  return { min, max, score, exponent };
}

function scaleDenominator(scale: ExactScale): { baseline: bigint; denominator: bigint } {
  const baseline = scale.min < ZERO ? scale.min : ZERO;
  const denominator = scale.max - baseline;
  if (denominator <= ZERO || scaledNumber(denominator, scale.exponent) <= 0) {
    throw new Error('SCORE_NOT_AVAILABLE');
  }
  return { baseline, denominator };
}

// Keep 32 significant decimal digits before the final conversion to a JS number.
// Classification uses the exact fraction below, independently of that conversion.
function rationalNumber(numerator: bigint, denominator: bigint): number {
  if (numerator === ZERO) return 0;
  let exponent = numerator.toString().length - denominator.toString().length;
  const belowPower = exponent >= 0
    ? numerator < denominator * powerOfTen(exponent)
    : numerator * powerOfTen(-exponent) < denominator;
  if (belowPower) exponent -= 1;
  const places = 31 - exponent;
  const digits = places >= 0
    ? numerator * powerOfTen(places) / denominator
    : numerator / (denominator * powerOfTen(-places));
  return scaledNumber(digits, -places);
}

export function scoreScaleAvailable(questionScores: QuestionScores): boolean {
  try {
    scaleDenominator(exactScale(questionScores));
    return true;
  } catch {
    return false;
  }
}

export function rawScoreScaleAvailable(questionScores: QuestionScores): boolean {
  try {
    exactScale(questionScores);
    return true;
  } catch {
    return false;
  }
}

export function evaluateRawScoreScale(questionScores: QuestionScores, selectedScores: readonly number[]): {
  score: number;
  minScore: number;
  maxScore: number;
  questionCount: number;
} {
  const scale = exactScale(questionScores, selectedScores);
  if (selectedScores.length !== questionScores.length || scale.score < scale.min || scale.score > scale.max) {
    throw new Error('SCORE_NOT_AVAILABLE');
  }
  return {
    score: scaledNumber(scale.score, scale.exponent),
    minScore: scaledNumber(scale.min, scale.exponent),
    maxScore: scaledNumber(scale.max, scale.exponent),
    questionCount: questionScores.length,
  };
}

export function scoreScaleRange(questionScores: QuestionScores): { min: number; max: number } {
  const scale = exactScale(questionScores);
  return { min: scaledNumber(scale.min, scale.exponent), max: scaledNumber(scale.max, scale.exponent) };
}

export function evaluateScoreScale(questionScores: QuestionScores, selectedScores: readonly number[]): {
  score: number;
  percentage: number;
  compareCutoff: (cutoff: number) => number;
} {
  const scale = exactScale(questionScores, selectedScores);
  const { baseline, denominator } = scaleDenominator(scale);
  if (scale.score < scale.min || scale.score > scale.max) throw new Error('SCORE_NOT_AVAILABLE');
  const numerator = (scale.score - baseline) * HUNDRED;
  return {
    score: scaledNumber(scale.score, scale.exponent),
    percentage: rationalNumber(numerator, denominator),
    compareCutoff: (cutoff) => {
      if (!Number.isInteger(cutoff)) throw new Error('SCORE_NOT_AVAILABLE');
      const boundary = BigInt(cutoff) * denominator;
      return numerator < boundary ? -1 : numerator > boundary ? 1 : 0;
    },
  };
}
