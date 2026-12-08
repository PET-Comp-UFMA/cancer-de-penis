import test from 'node:test';
import assert from 'node:assert/strict';
import { createEvaluatePublishedForm } from '@/modules/avaliacoes/application/use-cases/evaluate-published-form';
import type { PublishedEvaluationSnapshot } from '@/modules/avaliacoes/domain/types';
import { createEvaluationSubmissionController } from '@/modules/avaliacoes/presentation/submission';
import { toPublishedEvaluationSnapshot } from '@/modules/avaliacoes/application/mappers/published-form-snapshot';
import type { PublicFormDetail } from '@/modules/formularios/domain/types';

const snapshot: PublishedEvaluationSnapshot = {
  catalogKey: 'TESTE', publishedRevision: 3,
  questions: [{ id: 'q1', options: [{ id: 'no', score: 0 }, { id: 'yes', score: 1 }] }],
  resultBands: [{ id: 'b1', minScore: 0, maxScore: 100, risk: 'Resultado', description: 'ok' }],
};

function setup(value = snapshot) { let reads = 0; const evaluate = createEvaluatePublishedForm({ read: async () => { reads += 1; return value; } }); return { evaluate, reads: () => reads }; }

test('avalia resultado válido usando o snapshot e não devolve answers', async () => {
  const { evaluate } = setup();
  const result = await evaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ questionId: 'q1', optionId: 'yes', score: 999 }] });
  assert.equal(result.score, 1); assert.equal(result.publishedRevision, 3); assert.equal('answers' in result, false);
});

test('rejeita revisão divergente, respostas inválidas e lê uma vez', async () => {
  const { evaluate, reads } = setup();
  await assert.rejects(() => evaluate({ catalogKey: 'TESTE', publishedRevision: 2, answers: [{ questionId: 'q1', optionId: 'yes' }] }), /EVALUATION_REVISION_CONFLICT/);
  await assert.rejects(() => evaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [] }), /SCORE_INCOMPLETE_ANSWERS/);
  await assert.rejects(() => evaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ questionId: 'q1', optionId: 'wrong' }] }), /SCORE_INVALID_ANSWER/);
  assert.equal(reads(), 3);
});

test('rejeita payload malformado e pergunta duplicada', async () => {
  const { evaluate } = setup();
  await assert.rejects(() => evaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ questionId: 'q1' }] }), /EVALUATION_INVALID_REQUEST/);
  const duplicateSnapshot = { ...snapshot, questions: [...snapshot.questions, { id: 'q2', options: [{ id: 'no', score: 0 }] }] };
  const duplicateEvaluate = createEvaluatePublishedForm({ read: async () => duplicateSnapshot });
  await assert.rejects(() => duplicateEvaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ questionId: 'q1', optionId: 'yes' }, { questionId: 'q1', optionId: 'no' }] }), /SCORE_INVALID_ANSWER/);
  await assert.rejects(() => evaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ questionId: 'unknown', optionId: 'yes' }] }), /SCORE_INVALID_ANSWER/);
});

test('reativa após Strict Mode e navegação cancelada sem aceitar resposta tardia', () => {
  const submission = createEvaluationSubmissionController();
  submission.mount();
  submission.unmount();
  submission.mount();

  const firstRequest = submission.begin();
  assert.equal(submission.isSubmitting(), true);
  assert.equal(submission.invalidate(), true);
  assert.equal(submission.isSubmitting(), false);
  assert.equal(submission.canCommit(firstRequest), false);

  const secondRequest = submission.begin();
  assert.equal(submission.canCommit(secondRequest), true);
  assert.equal(submission.finish(firstRequest), false);
  assert.equal(submission.isSubmitting(), true);
  assert.equal(submission.finish(secondRequest), true);
  assert.equal(submission.isSubmitting(), false);
});

test('avalia domínios independentemente e preserva o contrato plano', async () => {
  const scoped: PublishedEvaluationSnapshot = {
    catalogKey: 'DIM', publishedRevision: 1, questions: [], resultBands: [],
    dimensions: [
      { id: 'd1', name: 'A', description: '', questions: [{ id: 'q1', options: [{ id: 'yes', score: 1 }] }], resultBands: [{ id: 'b1', minScore: 0, maxScore: 100, risk: 'A', description: '' }] },
      { id: 'd2', name: 'B', description: '', questions: [{ id: 'q2', options: [{ id: 'yes', score: 10 }] }], resultBands: [{ id: 'b2', minScore: 0, maxScore: 100, risk: 'B', description: '' }] },
    ],
  };
  const result = await createEvaluatePublishedForm({ read: async () => scoped })({ catalogKey: 'DIM', publishedRevision: 1, answers: [
    { dimensionId: 'd1', questionId: 'q1', optionId: 'yes', score: 999 } as unknown as { questionId: string; optionId: string; dimensionId: string },
    { dimensionId: 'd2', questionId: 'q2', optionId: 'yes' },
  ] });
  assert.equal('dimensions' in result, true);
  if ('dimensions' in result) { assert.equal(result.general, null); assert.deepEqual(result.dimensions.map(({ id, score }) => [id, score]), [['d1', 1], ['d2', 10]]); }
  const flat = await createEvaluatePublishedForm({ read: async () => snapshot })({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ questionId: 'q1', optionId: 'yes' }] });
  assert.equal('dimensions' in flat, false);
  assert.deepEqual(Object.keys(flat).sort(), ['band', 'percentage', 'publishedRevision', 'score']);
});

test('rejeita dimensão inexistente, duplicata e resposta no escopo errado', async () => {
  const scoped: PublishedEvaluationSnapshot = {
    ...snapshot,
    dimensions: [{ id: 'd1', name: 'A', description: '', questions: [{ id: 'q2', options: [{ id: 'yes', score: 1 }] }, { id: 'q3', options: [{ id: 'yes', score: 1 }] }], resultBands: snapshot.resultBands }],
  };
  const evaluate = createEvaluatePublishedForm({ read: async () => scoped });
  await assert.rejects(() => evaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ dimensionId: 'unknown', questionId: 'q2', optionId: 'yes' }] }), /SCORE_INVALID_ANSWER/);
  await assert.rejects(() => evaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ questionId: 'q1', optionId: 'yes' }] }), /SCORE_INCOMPLETE_ANSWERS/);
  await assert.rejects(() => evaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ questionId: 'q1', optionId: 'yes' }, { dimensionId: 'd1', questionId: 'q2', optionId: 'yes' }, { dimensionId: 'd1', questionId: 'q2', optionId: 'yes' }] }), /SCORE_INVALID_ANSWER/);
  await assert.rejects(() => evaluate({ catalogKey: 'TESTE', publishedRevision: 3, answers: [{ dimensionId: '', questionId: 'q2', optionId: 'yes' }] }), /EVALUATION_INVALID_REQUEST/);
});

test('publica e retorna a cor da faixa selecionada em dimensão', async () => {
  const form: PublicFormDetail = {
    id: 'form-1', catalogKey: 'COR', title: 'Cores', description: '', updatedAt: '', publishedRevision: 1, publishedAt: '',
    definition: { schemaVersion: 1, title: 'Cores', description: '', imageDataUrl: null, authors: [], questions: [], resultBands: [], dimensions: [{
      id: 'd1', name: 'D1', description: '', questions: [{ id: 'q1', prompt: '', type: 'two-options', alternatives: [{ id: 'yes', label: 'Sim', score: 1 }, { id: 'no', label: 'Não', score: 0 }] }],
      resultBands: [{ id: 'band', minScore: 0, maxScore: 100, risk: 'Dimensão', description: '', color: '#FF535B' }],
    }] },
  };
  const published = toPublishedEvaluationSnapshot(form);
  assert.equal(published.dimensions?.[0].resultBands[0].color, '#FF535B');
  const result = await createEvaluatePublishedForm({ read: async () => published })({ catalogKey: 'COR', publishedRevision: 1, answers: [{ dimensionId: 'd1', questionId: 'q1', optionId: 'yes' }] as never });
  if ('dimensions' in result) {
    assert.ok(result.dimensions[0].band);
    assert.equal(result.dimensions[0].band.color, '#FF535B');
  }
});
