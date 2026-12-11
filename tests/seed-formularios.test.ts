import { test } from 'node:test';
import assert from 'node:assert/strict';
import { definitionState, validateFormDefinition } from '../src/modules/formularios/application/service';
import { officialInstruments } from '../scripts/instrumentos-oficiais';
import { testFormDefinition } from '../scripts/seed-formularios-pure';

test('declaração sintética é aceita pelo parser com faixas contínuas e permanece não clínica', () => {
  const definition = validateFormDefinition(testFormDefinition());
  assert.equal(definitionState(definition), 'complete');
  assert.deepEqual(definition.resultBands.map(({ minScore, maxScore }) => [minScore, maxScore]), [[0, 33], [33, 66], [66, 100]]);
  assert.equal(definition.questions.length, 3);
  assert.deepEqual(definition.questions[0]?.alternatives.map(({ score }) => score), [0, 10]);
});

test('instrumentos oficiais usados pelo seed aceitam sua configuração atual', () => {
  for (const { catalogKey, definition } of officialInstruments()) {
    assert.equal(definitionState(definition), 'complete', catalogKey);
  }
});

