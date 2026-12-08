import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFormApplication } from '../src/modules/formularios/application/service';
import type { FormRepository } from '../src/modules/formularios/application/ports/form-repository';
import type { FormDefinition, FormDetail, FormListItem, FormResultBand, PublicFormDetail } from '../src/modules/formularios/domain/types';
import { toPublishedEvaluationSnapshot } from '../src/modules/avaliacoes/application/mappers/published-form-snapshot';
import { createEvaluatePublishedForm } from '../src/modules/avaliacoes/application/use-cases/evaluate-published-form';
import { computeScore, resolveBand } from '../src/modules/avaliacoes/domain/scoring';
import type { PublishedEvaluationSnapshot } from '../src/modules/avaliacoes/domain/types';

const ownerId = '11111111-1111-4111-8111-111111111111';
const formId = '22222222-2222-4222-8222-222222222222';

function bands(bounds: Array<[number | null, number | null]>, prefix = 'faixa'): FormResultBand[] {
  return bounds.map(([minScore, maxScore], index) => ({
    id: `${prefix}-${index + 1}`, minScore, maxScore, risk: `Risco ${index + 1}`, description: `Descrição ${index + 1}`,
  }));
}

function question(id: string, options: Array<[string, number]>, type: 'two-options' | 'likert' = 'two-options') {
  return { id, prompt: `Pergunta ${id}`, type, alternatives: options.map(([optionId, score]) => ({ id: optionId, label: optionId, score })) };
}

function definition(overrides: Partial<FormDefinition> = {}): FormDefinition {
  return {
    schemaVersion: 1, title: 'Formulário de teste', description: '', imageDataUrl: null, authors: [],
    questions: [question('q1', [['nao', 0], ['sim', 1]])],
    resultBands: bands([[0, 20], [20, 50], [50, 100]]),
    ...overrides,
  };
}

function detail(formDefinition: FormDefinition, overrides: Partial<FormListItem> = {}): FormDetail {
  return {
    id: formId, catalogKey: 'FORM-TESTE', title: formDefinition.title, description: formDefinition.description,
    status: 'unpublished', definitionState: 'complete', createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z', revision: 3, everPublished: false, ...overrides, definition: formDefinition,
  };
}

function memoryRepository(initial: FormDetail) {
  let current = structuredClone(initial);
  const calls: string[] = [];
  const repository: FormRepository = {
    listOwned: async () => ({ items: [current], total: 1, page: 1, pageSize: 10 }),
    create: async (owner, catalogKey, formDefinition) => {
      calls.push(`create:${owner}:${catalogKey}`);
      return detail(formDefinition, { id: '33333333-3333-4333-8333-333333333333', catalogKey, revision: 0 });
    },
    getOwned: async () => structuredClone(current),
    updateDefinition: async (_owner, _id, formDefinition, expectedRevision) => {
      calls.push(`updateDefinition:${expectedRevision}`);
      current = detail(formDefinition, { revision: expectedRevision + 1 });
      return structuredClone(current);
    },
    updateStatus: async (_owner, _id, status, expectedRevision) => {
      calls.push(`updateStatus:${status}:${expectedRevision}`);
      current = detail(current.definition, { status, revision: expectedRevision });
      return current;
    },
    deleteOwned: async () => { calls.push('delete'); },
  };
  return { repository, calls, read: () => structuredClone(current) };
}

function publicDetail(formDefinition: FormDefinition, publishedRevision = 7): PublicFormDetail {
  return {
    id: formId, catalogKey: 'FORM-TESTE', title: formDefinition.title, description: formDefinition.description,
    updatedAt: '2026-01-01T00:00:00.000Z', publishedRevision, publishedAt: '2026-01-01T00:00:00.000Z', definition: formDefinition,
  };
}

test('bloqueia publicação de faixas decimais ou inválidas mesmo com definitionState stale complete', async () => {
  for (const resultBands of [bands([[0.5, 20], [20, 100]], 'decimal'), bands([[0, 20], [22, 100]], 'gap')]) {
    const memory = memoryRepository(detail(definition({ resultBands }), { revision: 3, definitionState: 'complete' }));
    const application = createFormApplication({ formRepository: memory.repository, publishedFormReader: { list: async () => ({ items: [], total: 0, publishedTotal: 0, page: 1, pageSize: 10 }), read: async () => publicDetail(definition()) } });
    await assert.rejects(() => application.setOwnedFormStatus({ ownerId, formId, status: 'published', expectedRevision: 3 }), /FORM_NOT_READY/);
    assert.deepEqual(memory.calls, []);
  }
});

test('bloqueia publicação quando a revisão esperada diverge antes de verificar o status', async () => {
  const memory = memoryRepository(detail(definition(), { revision: 4, definitionState: 'complete' }));
  const application = createFormApplication({ formRepository: memory.repository, publishedFormReader: { list: async () => ({ items: [], total: 0, publishedTotal: 0, page: 1, pageSize: 10 }), read: async () => publicDetail(definition()) } });
  await assert.rejects(() => application.setOwnedFormStatus({ ownerId, formId, status: 'published', expectedRevision: 3 }), /FORM_REVISION_CONFLICT/);
  assert.deepEqual(memory.calls, []);
});

test('publicação exige uma escala calculável, inclusive quando o estado armazenado diz complete', async () => {
  for (const score of [0, -5]) {
    const source = definition({ questions: [question('q', [['a', score], ['b', score]])] });
    const memory = memoryRepository(detail(source));
    const application = createFormApplication({ formRepository: memory.repository, publishedFormReader: {
      list: async () => ({ items: [], total: 0, publishedTotal: 0, page: 1, pageSize: 10 }), read: async () => publicDetail(source),
    } });
    await assert.rejects(() => application.setOwnedFormStatus({ ownerId, formId, status: 'published', expectedRevision: 3 }), /FORM_NOT_READY/);
    assert.deepEqual(memory.calls, []);
  }
  const constantPositive = definition({ questions: [question('q', [['a', 5], ['b', 5]])] });
  const memory = memoryRepository(detail(constantPositive));
  const application = createFormApplication({ formRepository: memory.repository, publishedFormReader: {
    list: async () => ({ items: [], total: 0, publishedTotal: 0, page: 1, pageSize: 10 }), read: async () => publicDetail(constantPositive),
  } });
  await application.setOwnedFormStatus({ ownerId, formId, status: 'published', expectedRevision: 3 });
  assert.deepEqual(memory.calls, ['updateStatus:published:3']);
});

test('leitura e duplicação normalizam faixas legadas sem mutar a definição original', async () => {
  const legacy = definition({
    resultBands: bands([[0, 20], [21, 50], [51, 100]], 'legacy'),
    questions: [question('q-original', [['nao', 3], ['sim', 14]])],
  });
  const memory = memoryRepository(detail(legacy));
  const application = createFormApplication({ formRepository: memory.repository, publishedFormReader: { list: async () => ({ items: [], total: 0, publishedTotal: 0, page: 1, pageSize: 10 }), read: async () => publicDetail(legacy) } });
  const read = await application.readOwnedForm({ ownerId, formId });
  assert.deepEqual(read.definition.resultBands.map(({ id, minScore, maxScore, risk }) => ({ id, minScore, maxScore, risk })), [
    { id: 'legacy-1', minScore: 0, maxScore: 20, risk: 'Risco 1' },
    { id: 'legacy-2', minScore: 20, maxScore: 50, risk: 'Risco 2' },
    { id: 'legacy-3', minScore: 50, maxScore: 100, risk: 'Risco 3' },
  ]);
  assert.equal(read.definition.questions[0].alternatives[1].score, 14);
  assert.deepEqual(legacy.resultBands.map(({ minScore, maxScore }) => [minScore, maxScore]), [[0, 20], [21, 50], [51, 100]]);

  const duplicate = await application.duplicateOwnedForm({ ownerId, formId });
  assert.equal(duplicate.definition.title, 'Formulário de teste (cópia)');
  assert.deepEqual(duplicate.definition.resultBands.map(({ id, minScore, maxScore, risk }) => ({ id, minScore, maxScore, risk })), read.definition.resultBands.map(({ id, minScore, maxScore, risk }) => ({ id, minScore, maxScore, risk })));
  assert.equal(duplicate.definition.questions[0].alternatives[1].score, 14);
  assert.equal(memory.calls.filter((call) => call.startsWith('create:')).length, 1);
});

test('comandos com payload novo legado que contém gap de 1 ponto são rejeitados', async () => {
  const invalid = definition({ resultBands: bands([[0, 20], [22, 100]], 'new-gap') });
  for (const action of ['create', 'save'] as const) {
    const memory = memoryRepository(detail(definition()));
    const application = createFormApplication({ formRepository: memory.repository, publishedFormReader: { list: async () => ({ items: [], total: 0, publishedTotal: 0, page: 1, pageSize: 10 }), read: async () => publicDetail(definition()) } });
    if (action === 'create') await assert.rejects(() => application.createOwnedForm(ownerId, invalid), /FORM_INVALID_DEFINITION/);
    else await assert.rejects(() => application.saveOwnedDefinition({ ownerId, formId, definition: invalid, expectedRevision: 3 }), /FORM_INVALID_DEFINITION/);
    assert.deepEqual(memory.calls, []);
  }
});

test('snapshot publicado preserva IDs, nomes, scores e máximos ao normalizar formulário e dois domínios', () => {
  const source = definition({
    resultBands: bands([[0, 20], [21, 50], [51, 100]], 'general'),
    dimensions: [
      { id: 'd1', name: 'Sintomas', description: 'D1', questions: [question('d1-q', [['no', 0], ['yes', 3]])], resultBands: bands([[0, 33], [34, 66], [67, 100]], 'd1') },
      { id: 'd2', name: 'Qualidade', description: 'D2', questions: [question('d2-q', [['no', 0], ['yes', 4]])], resultBands: bands([[0, 20], [21, 50], [51, 100]], 'd2') },
    ],
  });
  const original = structuredClone(source);
  const snapshot = toPublishedEvaluationSnapshot(publicDetail(source));
  assert.deepEqual(snapshot.resultBands.map(({ id, minScore, maxScore }) => ({ id, minScore, maxScore })), [
    { id: 'general-1', minScore: 0, maxScore: 20 }, { id: 'general-2', minScore: 20, maxScore: 50 }, { id: 'general-3', minScore: 50, maxScore: 100 },
  ]);
  assert.deepEqual(snapshot.dimensions?.map(({ id, name, questions, resultBands }) => ({ id, name, score: questions[0].options[1].score, max: resultBands[2].maxScore, mins: resultBands.map((band) => band.minScore) })), [
    { id: 'd1', name: 'Sintomas', score: 3, max: 100, mins: [0, 33, 66] },
    { id: 'd2', name: 'Qualidade', score: 4, max: 100, mins: [0, 20, 50] },
  ]);
  assert.deepEqual(source, original);
});

test('computeScore cobre faixas positivas, PENRISK 3 Sim, Likert simétrico e limites contínuos', () => {
  const positive3to14 = { questions: [{ id: 'q', options: [{ id: 'min', score: 3 }, { id: 'max', score: 14 }] }], resultBands: bands([[0, 20], [20, 50], [50, 100]]) };
  const positive4to20 = { questions: [{ id: 'q', options: [{ id: 'min', score: 4 }, { id: 'max', score: 20 }] }], resultBands: bands([[0, 20], [20, 50], [50, 100]]) };
  assert.equal(computeScore(positive3to14, [{ questionId: 'q', optionId: 'min' }]).percentage, 100 * 3 / 14);
  assert.equal(computeScore(positive4to20, [{ questionId: 'q', optionId: 'min' }]).percentage, 20);

  const penriskQuestions = Array.from({ length: 13 }, (_, index) => ({ id: `q${index + 1}`, options: [{ id: 'nao', score: 0 }, { id: 'sim', score: 1 }] }));
  const penrisk = { questions: penriskQuestions, resultBands: bands([[0, 20], [20, 50], [50, 100]]) };
  const penriskAnswers = penriskQuestions.map((question, index) => ({ questionId: question.id, optionId: index < 3 ? 'sim' : 'nao' }));
  assert.equal(computeScore(penrisk, penriskAnswers).percentage, 3 / 13 * 100);

  const likertQuestions = Array.from({ length: 24 }, (_, index) => ({ id: `l${index + 1}`, options: [{ id: 'low', score: -2 }, { id: 'neutral', score: 0 }, { id: 'high', score: 2 }] }));
  const likert = { questions: likertQuestions, resultBands: bands([[0, 20], [20, 50], [50, 100]]) };
  assert.equal(computeScore(likert, likertQuestions.map(({ id }) => ({ questionId: id, optionId: 'neutral' }))).percentage, 50);

  const classificationBands = bands([[0, 20], [20, 50], [50, 100]]);
  assert.equal(resolveBand(classificationBands, 20).id, 'faixa-1');
  assert.equal(resolveBand(classificationBands, 20.4).id, 'faixa-2');
  assert.equal(resolveBand(classificationBands, 50).id, 'faixa-2');
  assert.equal(Math.round(20.4), 20);
});

test('createEvaluatePublishedForm avalia snapshot em memória e rejeita revisão divergente', async () => {
  const snapshot: PublishedEvaluationSnapshot = {
    catalogKey: 'APLICACAO', publishedRevision: 9,
    questions: [{ id: 'q', options: [{ id: 'no', score: 0 }, { id: 'yes', score: 1 }] }],
    resultBands: bands([[0, 20], [20, 50], [50, 100]]),
    dimensions: [
      { id: 'd1', name: 'D1', description: '', questions: [{ id: 'd1q', options: [{ id: 'no', score: 0 }, { id: 'yes', score: 3 }] }], resultBands: bands([[0, 20], [20, 50], [50, 100]]) },
      { id: 'd2', name: 'D2', description: '', questions: [{ id: 'd2q', options: [{ id: 'no', score: 0 }, { id: 'yes', score: 4 }] }], resultBands: bands([[0, 20], [20, 50], [50, 100]]) },
    ],
  };
  const evaluate = createEvaluatePublishedForm({ read: async () => snapshot });
  const result = await evaluate({ catalogKey: 'APLICACAO', publishedRevision: 9, answers: [
    { questionId: 'q', optionId: 'yes' }, { dimensionId: 'd1', questionId: 'd1q', optionId: 'yes' }, { dimensionId: 'd2', questionId: 'd2q', optionId: 'yes' },
  ] });
  assert.ok('dimensions' in result);
  assert.equal(result.general?.score, 1);
  assert.deepEqual(result.dimensions.map(({ id, score, percentage }) => ({ id, score, percentage })), [
    { id: 'd1', score: 3, percentage: 100 }, { id: 'd2', score: 4, percentage: 100 },
  ]);
  await assert.rejects(() => evaluate({ catalogKey: 'APLICACAO', publishedRevision: 8, answers: [] }), /EVALUATION_REVISION_CONFLICT/);
});
