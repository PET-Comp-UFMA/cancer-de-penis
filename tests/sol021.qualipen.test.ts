import assert from 'node:assert/strict';
import test from 'node:test';
import { officialInstruments } from '../scripts/instrumentos-oficiais';
import { QUALIPEN_DOMAIN_SPECS, isQualipenDomainDefinition, upgradeQualipenDefinition } from '../scripts/qualipen-dominios';
import type { FormDefinition } from '../src/modules/formularios/domain/types';

function qualipen() { return officialInstruments().find(({ catalogKey }) => catalogKey === 'QUALIPEN')!.definition; }

test('QUALIPEN declara explicitamente todos os 24 itens sem duplicação ou lacuna', () => {
  const definition = qualipen();
  const grouped = definition.dimensions!.flatMap((dimension) => dimension.questions.map(({ id }) => id));
  assert.deepEqual(grouped, QUALIPEN_DOMAIN_SPECS.flatMap(({ questionIds }) => questionIds));
  assert.equal(new Set(grouped).size, 24);
  assert.deepEqual(definition.questions, []);
  assert.deepEqual(definition.resultBands, []);
  assert.equal(definition.resultDisplay, 'score');
  assert.deepEqual(definition.dimensions!.map(({ id, name, questions }) => [id, name, questions.length]), [
    ['sintomas', 'Sintomas', 14], ['funcao-sexual', 'Função sexual', 6], ['suporte-social', 'Suporte social', 4],
  ]);
});

test('upgrade é puro, idempotente e preserva metadados e perguntas conhecidas', () => {
  const current = qualipen();
  const legacy: FormDefinition = {
    ...current,
    questions: current.dimensions!.flatMap(({ questions }) => questions),
    resultBands: [{ id: 'legacy', minScore: 0, maxScore: 100, risk: 'Legado', description: 'inativo' }],
    dimensions: undefined,
  };
  const result = upgradeQualipenDefinition(legacy);
  assert.deepEqual(result.conflicts, []);
  assert.equal(result.definition.authors[0]?.imageDataUrl, legacy.authors[0]?.imageDataUrl);
  assert.deepEqual(result.definition.dimensions!.flatMap(({ questions }) => questions), legacy.questions);
  assert.equal(isQualipenDomainDefinition(result.definition), true);
  assert.deepEqual(result.definition.resultBands, legacy.resultBands);
  const second = upgradeQualipenDefinition(result.definition);
  assert.deepEqual(second.conflicts, []);
  assert.deepEqual(second.definition, result.definition);
});

test('upgrade aceita reordenação por ID e bloqueia pergunta manual desconhecida', () => {
  const current = qualipen();
  const legacy: FormDefinition = {
    ...current,
    questions: current.dimensions!.flatMap(({ questions }) => questions).toReversed(),
    dimensions: undefined,
    resultBands: [],
  };
  assert.deepEqual(upgradeQualipenDefinition(legacy).conflicts, []);
  const manual = { ...legacy, questions: [...legacy.questions, { ...legacy.questions[0], id: 'manual-1', prompt: 'Pergunta manual' }] };
  const conflict = upgradeQualipenDefinition(manual);
  assert.ok(conflict.conflicts.some(({ code }) => code === 'UNKNOWN_MANUAL_QUESTION'));
  assert.deepEqual(conflict.definition, manual);
  assert.equal(conflict.changed, false);
});

test('upgrade não classifica uma pergunta manual só porque reutiliza um ID oficial', () => {
  const official = qualipen();
  const manual: FormDefinition = {
    ...official, dimensions: undefined,
    questions: official.dimensions!.flatMap((domain) => domain.questions).map((question) =>
      question.id === 'q1' ? { ...question, prompt: 'Pergunta alterada pelo administrador' } : question),
  };
  const result = upgradeQualipenDefinition(manual);
  assert.ok(result.conflicts.length > 0);
  assert.deepEqual(result.definition, manual);
  assert.equal(result.changed, false);
});

test('upgrade preserva faixas gerais legadas mesmo quando o modo já é score', () => {
  const current = qualipen();
  const generalBands = [{ id: 'legacy', minScore: 0, maxScore: 100, risk: 'Legado', description: 'geral' }];
  const legacy: FormDefinition = {
    ...current,
    questions: current.dimensions!.flatMap(({ questions }) => questions),
    resultBands: generalBands,
    dimensions: undefined,
  };
  const result = upgradeQualipenDefinition(legacy);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.definition.dimensions!.map(({ resultBands }) => resultBands), [generalBands, generalBands, generalBands]);
});

test('upgrade transporta metadados de domínios legados por composição temática', () => {
  const current = qualipen();
  const legacyDimensions = current.dimensions!.map((dimension, index) => ({
    ...dimension,
    id: `legacy-domain-${index + 1}`,
    description: `Descrição legada ${index + 1}`,
    resultBands: [{ id: `legacy-band-${index + 1}`, minScore: 0, maxScore: 100, risk: 'Legado', description: `Faixa ${index + 1}` }],
  }));
  const legacy: FormDefinition = { ...current, dimensions: legacyDimensions, questions: [], resultBands: [] };
  const result = upgradeQualipenDefinition(legacy);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.definition.dimensions!.map(({ description, resultBands }) => ({ description, resultBands })), legacyDimensions.map(({ description, resultBands }) => ({ description, resultBands })));
});

test('upgrade associa metadados pela temática mesmo com IDs canônicos trocados', () => {
  const current = qualipen();
  const legacy = { ...current, dimensions: current.dimensions!.map((domain, index) => ({
    ...domain, id: ['funcao-sexual', 'sintomas', 'suporte-social'][index], description: `Descrição ${domain.name}`,
  })) };
  const result = upgradeQualipenDefinition(legacy);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.definition.dimensions!.map(({ description }) => description), ['Descrição Sintomas', 'Descrição Função sexual', 'Descrição Suporte social']);
});
