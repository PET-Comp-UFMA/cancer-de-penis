import assert from 'node:assert/strict';
import test from 'node:test';
import { computeEvaluationResult, computeScore, isScorable } from '../src/modules/avaliacoes/domain/scoring';
import { createEvaluatePublishedForm } from '../src/modules/avaliacoes/application/use-cases/evaluate-published-form';
import type { PublishedEvaluationSnapshot } from '../src/modules/avaliacoes/domain/types';

function question(id: string, scores: number[]) {
  return { id, options: scores.map((score) => ({ id: `${id}-${score}`, score })) };
}

function answers(questions: readonly { id: string; options: readonly { id: string }[] }[], optionIndex = 0) {
  return questions.map((item) => ({ questionId: item.id, optionId: item.options[optionIndex].id }));
}

test('os dois modos associam alternativas à pergunta mesmo quando as respostas chegam fora de ordem', () => {
  const form = {
    questions: [
      { id: 'q1', options: [{ id: 'sim', score: 1 }, { id: 'nao', score: 0 }] },
      { id: 'q2', options: [{ id: 'sim', score: 4 }, { id: 'nao', score: 0 }] },
    ],
    resultBands: [{ id: 'todas', minScore: 0, maxScore: 100, risk: 'Faixa de teste', description: '' }],
  };
  const reversed = [{ questionId: 'q2', optionId: 'sim' }, { questionId: 'q1', optionId: 'nao' }];
  assert.equal(computeScore(form, reversed).percentage, 80);
  assert.equal(computeEvaluationResult(form, reversed, 'score').score, 4);
});

test('modo score calcula o placar exato, inclusive valores negativos, sem percentual ou faixa', () => {
  const form = { resultDisplay: 'score' as const, questions: [question('q1', [-2, 0, 2]), question('q2', [-3, 1, 4])], resultBands: [] };
  const result = computeEvaluationResult(form, answers(form.questions, 0));
  assert.deepEqual(result, { resultDisplay: 'score', score: -5, minScore: -5, maxScore: 6, questionCount: 2 });
  assert.equal('percentage' in result, false);
  assert.equal('band' in result, false);
  assert.equal(isScorable(form), true);
});

test('modo score não transforma zero em 50 e suporta escalas constantes zero e negativa', () => {
  const zero = { resultDisplay: 'score' as const, questions: [question('q', [0, 0])], resultBands: [] };
  const negative = { resultDisplay: 'score' as const, questions: [question('q', [-4, -4]), question('r', [-1, -1])], resultBands: [] };
  assert.deepEqual(computeEvaluationResult(zero, answers(zero.questions)), { resultDisplay: 'score', score: 0, minScore: 0, maxScore: 0, questionCount: 1 });
  assert.deepEqual(computeEvaluationResult(negative, answers(negative.questions)), { resultDisplay: 'score', score: -5, minScore: -5, maxScore: -5, questionCount: 2 });
  assert.equal(isScorable(zero), true);
  assert.equal(isScorable(negative), true);
});

test('computeScore legacy permanece dependente de faixas e modo ausente usa interpretação', () => {
  const form = { questions: [question('q', [0, 1])], resultBands: [{ id: 'low', minScore: 0, maxScore: 100, risk: 'Baixo', description: '' }] };
  const result = computeEvaluationResult(form, answers(form.questions, 1));
  assert.ok('percentage' in result);
  assert.ok('band' in result);
  assert.equal(result.score, 1);
  assert.equal(result.percentage, 100);
  assert.equal(result.band.id, 'low');
  assert.equal(computeScore(form, answers(form.questions, 0)).percentage, 0);
});

test('modo score preserva faixas inativas sem exigir contiguidade ou extremos', () => {
  const form = {
    resultDisplay: 'score' as const,
    questions: [question('q', [-1, 1])],
    resultBands: [{ id: 'legacy', minScore: 30, maxScore: 40, risk: 'Legado', description: '' }],
  };
  assert.equal(isScorable(form), true);
  assert.doesNotThrow(() => computeEvaluationResult(form, answers(form.questions, 1)));
});

test('escalas de domínio retornam min, max e quantidade próprios', () => {
  const snapshot: PublishedEvaluationSnapshot = {
    catalogKey: 'DOM', publishedRevision: 7, questions: [], resultBands: [], resultDisplay: 'score',
    dimensions: [
      { id: 'a', name: 'A', description: '', questions: [question('a1', [-2, 3])], resultBands: [] },
      { id: 'b', name: 'B', description: '', questions: [question('b1', [0, 2]), question('b2', [4, 9])], resultBands: [] },
    ],
  };
  assert.deepEqual(snapshot.dimensions?.map((domain) => {
    const item = computeEvaluationResult({ ...domain, resultDisplay: snapshot.resultDisplay }, answers(domain.questions, 0));
    assert.ok('resultDisplay' in item && item.resultDisplay === 'score');
    return { resultDisplay: item.resultDisplay, score: item.score, minScore: item.minScore, maxScore: item.maxScore, questionCount: item.questionCount };
  }), [
    { resultDisplay: 'score', score: -2, minScore: -2, maxScore: 3, questionCount: 1 },
    { resultDisplay: 'score', score: 4, minScore: 4, maxScore: 11, questionCount: 2 },
  ]);
});

test('API herda score para domínios, ignora score auditado e exige revisão do snapshot', async () => {
  const snapshot: PublishedEvaluationSnapshot = {
    catalogKey: 'DOM', publishedRevision: 9, questions: [], resultBands: [], resultDisplay: 'score',
    dimensions: [{ id: 'd1', name: 'Domínio', description: '', questions: [question('q1', [-2, 4])], resultBands: [] }],
  };
  const evaluate = createEvaluatePublishedForm({ read: async () => snapshot });
  const result = await evaluate({ catalogKey: 'DOM', publishedRevision: 9, answers: [{ dimensionId: 'd1', questionId: 'q1', optionId: 'q1-4', score: -999 }] });
  assert.equal('answers' in result, false);
  if (!('dimensions' in result)) assert.fail('resultado sem dimensões');
  const domain = result.dimensions[0];
  if (!('resultDisplay' in domain) || domain.resultDisplay !== 'score') assert.fail('domínio sem resultado bruto');
  assert.deepEqual({ id: domain.id, resultDisplay: domain.resultDisplay, score: domain.score, minScore: domain.minScore, maxScore: domain.maxScore, questionCount: domain.questionCount },
    { id: 'd1', resultDisplay: 'score', score: 4, minScore: -2, maxScore: 4, questionCount: 1 });
  await assert.rejects(() => evaluate({ catalogKey: 'DOM', publishedRevision: 8, answers: [{ dimensionId: 'd1', questionId: 'q1', optionId: 'q1-4' }] }), /EVALUATION_REVISION_CONFLICT/);
});
