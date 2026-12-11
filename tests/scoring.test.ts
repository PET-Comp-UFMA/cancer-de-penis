import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeScore, isScorable, producibleScoreRange, resolveBand, scoreToPercentage } from '../src/modules/avaliacoes/domain/scoring';
import { evaluateScoreScale, scoreScaleAvailable, scoreScaleRange } from '../src/shared/lib/score-scale';
import type { FormDefinition, FormResultBand } from '../src/modules/instrumentos/domain/form-definitions';

function band(id: string, minScore: number | null, maxScore: number | null, risk = id): FormResultBand {
  return { id, minScore, maxScore, risk, description: `Descrição ${id}` };
}

function form(overrides: Partial<Pick<FormDefinition, 'questions' | 'resultBands'>>): FormDefinition {
  return {
    slug: 'teste',
    catalogKey: 'TESTE',
    title: 'Teste',
    description: '',
    heroImage: '',
    authors: [],
    questions: [
      {
        id: 'q1',
        prompt: 'Q1',
        answerType: 'single-choice',
        options: [
          { id: 'a', label: 'A', score: 0 },
          { id: 'b', label: 'B', score: 10 },
        ],
      },
      {
        id: 'q2',
        prompt: 'Q2',
        answerType: 'single-choice',
        options: [
          { id: 'a', label: 'A', score: 0 },
          { id: 'b', label: 'B', score: 10 },
        ],
      },
    ],
    // Percentage-based (0–100), per the standard classification: até 33%
    // Baixo, 34–66% Médio, acima de 66% Alto.
    resultBands: [band('low', 0, 33), band('mid', 34, 66), band('high', 67, 100)],
    questionnaireStatus: 'ready',
    ...overrides,
  };
}

test('resolveBand: both ends of a band are inclusive', () => {
  const bands = [band('low', 0, 33), band('high', 34, 100)];
  assert.equal(resolveBand(bands, 33).id, 'low');
  assert.equal(resolveBand(bands, 34).id, 'high');
});

test('resolveBand: matches at 0% and 100%', () => {
  const bands = [band('low', 0, 33), band('mid', 34, 66), band('high', 67, 100)];
  assert.equal(resolveBand(bands, 0).id, 'low');
  assert.equal(resolveBand(bands, 100).id, 'high');
});

test('resolveBand: gap between bands throws SCORE_NO_MATCHING_BAND', () => {
  const bands = [band('low', 0, 30), band('high', 35, 100)];
  assert.throws(() => resolveBand(bands, 32), /SCORE_NO_MATCHING_BAND/);
});

test('resolveBand: overlapping bands throw SCORE_AMBIGUOUS_BAND', () => {
  const bands = [band('low', 0, 40), band('high', 30, 100)];
  assert.throws(() => resolveBand(bands, 35), /SCORE_AMBIGUOUS_BAND/);
});

test('computeScore: sums selected alternative scores and resolves the band', () => {
  const definition = form({});
  const result = computeScore(definition, [
    { questionId: 'q1', optionId: 'b' },
    { questionId: 'q2', optionId: 'a' },
  ]);
  assert.equal(result.score, 10);
  assert.equal(result.band.id, 'mid');
  assert.equal(result.percentage, 50);
});

test('computeScore: respects unequal weights and reverse-scored alternatives', () => {
  const definition = form({ questions: [
    { id: 'q1', prompt: 'Q1', answerType: 'single-choice', options: [
      { id: 'yes', label: 'Sim', score: 0 }, { id: 'no', label: 'Não', score: 3 },
    ] },
    { id: 'q2', prompt: 'Q2', answerType: 'single-choice', options: [
      { id: 'yes', label: 'Sim', score: 1 }, { id: 'no', label: 'Não', score: 0 },
    ] },
  ] });
  const result = (first: string, second: string) => computeScore(definition, [
    { questionId: 'q1', optionId: first }, { questionId: 'q2', optionId: second },
  ]);
  assert.equal(result('yes', 'no').percentage, 0);
  assert.equal(result('yes', 'yes').percentage, 25);
  assert.equal(result('no', 'no').percentage, 75);
  assert.equal(result('no', 'yes').percentage, 100);
});

test('producibleScoreRange: sums min/max option score per question', () => {
  assert.deepEqual(producibleScoreRange(form({})), { min: 0, max: 20 });
});

test('scoreToPercentage: 0 at a zero minimum, 100 at the maximum, exact in between', () => {
  const definition = form({});
  assert.equal(scoreToPercentage(definition, 0), 0);
  assert.equal(scoreToPercentage(definition, 20), 100);
  assert.equal(scoreToPercentage(definition, 6), 30);
});

test('scoreToPercentage: allows a positive constant range and rejects zero or negative ranges', () => {
  const definition = form({
    questions: [
      { id: 'q1', prompt: 'Q1', answerType: 'single-choice', options: [{ id: 'a', label: 'A', score: 5 }] },
    ],
  });
  assert.equal(scoreToPercentage(definition, 5), 100);
  assert.throws(() => scoreToPercentage({ questions: [{ id: 'q1', options: [{ id: 'a', score: 0 }] }] }, 0), /SCORE_NOT_AVAILABLE/);
  assert.throws(() => scoreToPercentage({ questions: [{ id: 'q1', options: [{ id: 'a', score: -5 }] }] }, -5), /SCORE_NOT_AVAILABLE/);
});

test('computeScore: missing answer throws SCORE_INCOMPLETE_ANSWERS', () => {
  const definition = form({});
  assert.throws(() => computeScore(definition, [{ questionId: 'q1', optionId: 'a' }]), /SCORE_INCOMPLETE_ANSWERS/);
});

test('computeScore: unknown option id throws SCORE_INVALID_ANSWER', () => {
  const definition = form({});
  assert.throws(
    () => computeScore(definition, [
      { questionId: 'q1', optionId: 'nope' },
      { questionId: 'q2', optionId: 'a' },
    ]),
    /SCORE_INVALID_ANSWER/,
  );
});

test('isScorable: false when resultBands is empty', () => {
  assert.equal(isScorable(form({ resultBands: [] })), false);
});

test('isScorable: false when an alternative score is null', () => {
  const definition = form({
    questions: [
      {
        id: 'q1',
        prompt: 'Q1',
        answerType: 'single-choice',
        options: [
          { id: 'a', label: 'A', score: null },
          { id: 'b', label: 'B', score: 10 },
        ],
      },
    ],
  });
  assert.equal(isScorable(definition), false);
});

test('computeScore: throws SCORE_NOT_AVAILABLE when the form is not scorable', () => {
  const definition = form({ resultBands: [] });
  assert.throws(
    () => computeScore(definition, [
      { questionId: 'q1', optionId: 'a' },
      { questionId: 'q2', optionId: 'a' },
    ]),
    /SCORE_NOT_AVAILABLE/,
  );
});

// Replicates the "Exemplo rápido" worked example from the clinical scoring
// logic provided by the project owner: a symmetric 5-point Likert scale
// (-2..+2) over 24 questions, normalized to a 0–100% score and classified as
// até 33% Baixo / 34–66% Médio / acima de 66% Alto.
test('computeScore: matches the reference Likert scoring example (24 questions, score 4 -> ~54% -> Risco Médio)', () => {
  const likertOptions = [
    { id: 'discordo-totalmente', label: 'Discordo totalmente', score: -2 },
    { id: 'discordo-um-pouco', label: 'Discordo um pouco', score: -1 },
    { id: 'neutro', label: 'Nem discordo, nem concordo', score: 0 },
    { id: 'concordo-um-pouco', label: 'Concordo um pouco', score: 1 },
    { id: 'concordo-totalmente', label: 'Concordo totalmente', score: 2 },
  ];
  const questions = Array.from({ length: 24 }, (_, index) => ({
    id: `q${index + 1}`,
    prompt: `Pergunta ${index + 1}`,
    answerType: 'single-choice' as const,
    options: likertOptions,
  }));
  const definition = form({
    questions,
    resultBands: [band('baixo', 0, 33, 'Risco Baixo'), band('medio', 34, 66, 'Risco Médio'), band('alto', 67, 100, 'Risco Alto')],
  });

  // 10x "Concordo um pouco" (+1), 8x "Nem discordo, nem concordo" (0), 6x "Discordo um pouco" (-1)
  const answers = [
    ...Array.from({ length: 10 }, (_, i) => ({ questionId: `q${i + 1}`, optionId: 'concordo-um-pouco' })),
    ...Array.from({ length: 8 }, (_, i) => ({ questionId: `q${11 + i}`, optionId: 'neutro' })),
    ...Array.from({ length: 6 }, (_, i) => ({ questionId: `q${19 + i}`, optionId: 'discordo-um-pouco' })),
  ];

  const result = computeScore(definition, answers);
  assert.equal(result.score, 4);
  assert.equal(result.percentage, 54.166666666666664);
  assert.equal(result.band.risk, 'Risco Médio');
});

test('scoreToPercentage: uses zero or the summed minimum as the baseline without rounding', () => {
  const oneQuestion = (min: number, max: number) => ({ questions: [{ id: 'q1', options: [
    { id: 'min', score: min }, { id: 'max', score: max },
  ] }] });
  assert.equal(scoreToPercentage(oneQuestion(3, 14), 3), 100 * 3 / 14);
  assert.equal(scoreToPercentage(oneQuestion(4, 20), 4), 20);
  assert.equal(scoreToPercentage(oneQuestion(3, 13), 3), 100 * 3 / 13);
  assert.equal(scoreToPercentage(oneQuestion(-48, 48), 0), 50);
  assert.throws(() => scoreToPercentage(oneQuestion(0, 20), 30), /SCORE_NOT_AVAILABLE/);
  assert.throws(() => scoreToPercentage(oneQuestion(0, 20), -1), /SCORE_NOT_AVAILABLE/);
  assert.throws(() => scoreToPercentage(oneQuestion(0, 20), Number.NaN), /SCORE_NOT_AVAILABLE/);
  assert.throws(() => scoreToPercentage({ questions: [{ id: 'q1', options: [
    { id: 'min', score: 0 }, { id: 'max', score: Number.POSITIVE_INFINITY },
  ] }] }, 0), /SCORE_NOT_AVAILABLE/);
});

test('resolveBand: classifies exact and fractional cut points continuously', () => {
  const bands = [band('low', 0, 20), band('medium', 20, 50), band('high', 50, 100)];
  assert.equal(resolveBand(bands, 20).id, 'low');
  assert.equal(resolveBand(bands, 20.4).id, 'medium');
  assert.equal(resolveBand(bands, 50).id, 'medium');
  assert.equal(resolveBand(bands, 50.4).id, 'high');
});

function scaleForm(questionScores: readonly (readonly (number | null)[])[], resultBands = [band('low', 0, 28), band('high', 28, 100)]) {
  return form({
    questions: questionScores.map((scores, questionIndex) => ({
      id: `q${questionIndex}`,
      prompt: `Q${questionIndex}`,
      answerType: 'single-choice',
      options: scores.map((score, optionIndex) => ({ id: `o${optionIndex}`, label: `${optionIndex}`, score })),
    })),
    resultBands,
  });
}

function selectedAnswers(indices: readonly number[]) {
  return indices.map((optionIndex, questionIndex) => ({ questionId: `q${questionIndex}`, optionId: `o${optionIndex}` }));
}

test('computeScore: 7/25 is exactly 28% at the inclusive cutoff, preserving band metadata', () => {
  const low = { ...band('low', 0, 28), color: '#123456' };
  const definition = scaleForm([[0, 7, 25]], [band('high', 28, 100), low]);
  const result = computeScore(definition, selectedAnswers([1]));
  assert.equal(result.score, 7);
  assert.equal(result.percentage, 28);
  assert.deepEqual(result.band, low);
  assert.equal(scoreToPercentage(definition, 7), 28);
  // An explicitly supplied JS percentage still retains its original meaning.
  assert.equal(resolveBand(definition.resultBands, 7 / 25 * 100).id, 'high');
});

test('computeScore: decimal selections and extrema are summed exactly before classification', () => {
  const definition = scaleForm([[0, 0.1, 0.5], [0, 0.2, 1]], [band('low', 0, 20), band('high', 20, 100)]);
  const result = computeScore(definition, selectedAnswers([1, 1]));
  assert.equal(result.score, 0.3);
  assert.equal(result.percentage, 20);
  assert.equal(result.band.id, 'low');
  assert.deepEqual(producibleScoreRange(definition), { min: 0, max: 1.5 });

  assert.deepEqual(scoreScaleRange([[0.1], [0.2, 0.3]]), { min: 0.3, max: 0.4 });
  assert.deepEqual(scoreScaleRange([[1e16], [0.1], [-1e16, 0]]), { min: 0.1, max: 1e16 });
  assert.equal(evaluateScoreScale([[1e16], [0.1], [-1e16, 0]], [1e16, 0.1, -1e16]).score, 0.1);
});

test('computeScore: genuinely above-cutoff values stay above, even when the JS result rounds to the cutoff', () => {
  const above = computeScore(scaleForm([[0, 28.000001, 100]]), selectedAnswers([1]));
  assert.equal(above.percentage, 28.000001);
  assert.equal(above.band.id, 'high');

  const scores = [[0, 0.28, 1], [0, 1e-18]];
  const exact = evaluateScoreScale(scores, [0.28, 1e-18]);
  assert.equal(exact.percentage, 28);
  assert.equal(exact.compareCutoff(28), 1);
  assert.equal(computeScore(scaleForm(scores), selectedAnswers([1, 1])).band.id, 'high');
});

test('score scale: understands scientific notation and very small finite values', () => {
  for (const [score, max] of [[7e-7, 2.5e-6], [7e21, 2.5e22]]) {
    const result = evaluateScoreScale([[0, score, max]], [score]);
    assert.equal(result.percentage, 28);
    assert.equal(result.compareCutoff(28), 0);
  }
  const smallest = evaluateScoreScale([[0, Number.MIN_VALUE]], [Number.MIN_VALUE]);
  assert.equal(smallest.percentage, 100);
  assert.equal(smallest.compareCutoff(100), 0);
  const positive = evaluateScoreScale([[0, Number.MIN_VALUE, 1e308]], [Number.MIN_VALUE]);
  assert.equal(positive.percentage, 0);
  assert.equal(positive.compareCutoff(0), 1);
});

test('score scale: mixed weights cancel exactly and negative minima retain their baseline', () => {
  const balanced = evaluateScoreScale([[0.1, 0.2], [-0.1, 0.2]], [0.1, -0.1]);
  assert.equal(balanced.score, 0);
  assert.equal(balanced.percentage, 0);
  assert.deepEqual(scoreScaleRange([[0.1, 0.2], [-0.1, 0.2]]), { min: 0, max: 0.4 });
  for (const [score, percentage] of [[-48, 0], [0, 50], [48, 100]]) {
    assert.equal(evaluateScoreScale([[-48, 0, 48]], [score]).percentage, percentage);
  }
  assert.equal(evaluateScoreScale([[-8, -4]], [-6]).percentage, 50);
});

test('score scale: invalid questions, unavailable denominators and overflowing totals are rejected', () => {
  const unavailable = [[], [[]], [[null]], [[Number.NaN]], [[Infinity]], [[-Infinity]],
    [[0]], [[-5]], [[1e308], [1e308]], [[-1e308, 1e308]]];
  for (const scores of unavailable) {
    assert.equal(scoreScaleAvailable(scores), false);
    assert.equal(isScorable(scaleForm(scores)), false);
    assert.throws(() => evaluateScoreScale(scores, [0]), /SCORE_NOT_AVAILABLE/);
    assert.throws(() => computeScore(scaleForm(scores), []), /SCORE_NOT_AVAILABLE/);
  }
  assert.equal(scoreScaleAvailable([[5]]), true);
  assert.equal(isScorable(scaleForm([[5]])), true);
  assert.equal(computeScore(scaleForm([[5]]), selectedAnswers([0])).percentage, 100);
  assert.equal(scoreScaleAvailable([[0.1], [-0.1]]), false);
  assert.throws(() => evaluateScoreScale([[0, 1]], [Number.NaN]), /SCORE_NOT_AVAILABLE/);
  assert.throws(() => evaluateScoreScale([[0, 1]], [Infinity]), /SCORE_NOT_AVAILABLE/);
  assert.throws(() => evaluateScoreScale([[0, 1]], [0.5]).compareCutoff(50.1), /SCORE_NOT_AVAILABLE/);
});

test('computeScore: validates band coverage and integer cutoffs before calculation', () => {
  for (const bands of [[], [band('low', 0, 20), band('high', 21.5, 100)],
    [band('low', 0, 20.5), band('high', 20.5, 100)],
    [band('low', 0, 20), band('high', 22, 100)],
    [band('low', 0, 60), band('high', 50, 100)]]) {
    const definition = scaleForm([[0, 1]], bands);
    assert.equal(isScorable(definition), false);
    assert.throws(() => computeScore(definition, []), /SCORE_NOT_AVAILABLE/);
  }
});

test('computeScore: legacy fractional boundaries have no gaps and exact cuts belong to the lower band', () => {
  const legacy = [band('low', 0, 20), band('medium', 21, 50), band('high', 51, 100)];
  for (const [percentage, expected] of [[0, 'low'], [20, 'low'], [20.4, 'medium'], [50, 'medium'], [50.4, 'high'], [100, 'high']] as const) {
    const result = computeScore(scaleForm([[0, percentage, 100]], legacy), selectedAnswers([1]));
    assert.equal(result.percentage, percentage);
    assert.equal(result.band.id, expected);
  }
});

test('computeScore: reversed legacy zero-point bands resolve exact zero before the positive interval', () => {
  const legacy = [band('positive', 1, 100), band('zero', 0, 0)];
  const definition = scaleForm([[0, 1, 100]], legacy);
  assert.equal(computeScore(definition, selectedAnswers([0])).band.id, 'zero');
  assert.equal(computeScore(definition, selectedAnswers([1])).band.id, 'positive');
  assert.equal(resolveBand(legacy, 0).id, 'zero');
  assert.equal(resolveBand(legacy, 0.01).id, 'positive');
  const continuous = [band('positive', 0, 100), band('zero', 0, 0)];
  assert.equal(computeScore(scaleForm([[0, 1]], continuous), selectedAnswers([0])).band.id, 'zero');
});

test('computeScore: a legacy one-point band gains its continuous lower boundary', () => {
  const legacy = [band('high', 22, 100), band('singleton', 21, 21), band('low', 0, 20)];
  for (const [percentage, expected] of [[20, 'low'], [20.4, 'singleton'], [21, 'singleton'], [21.01, 'high']] as const) {
    assert.equal(computeScore(scaleForm([[0, percentage, 100]], legacy), selectedAnswers([1])).band.id, expected);
  }
});
