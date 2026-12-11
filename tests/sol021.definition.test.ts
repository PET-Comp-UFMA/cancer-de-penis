import assert from 'node:assert/strict';
import test from 'node:test';
import { definitionState, questionsComplete } from '../src/modules/formularios/domain/completeness';
import { FormDefinitionError, validateFormDefinition } from '../src/modules/formularios/domain/definition';
import { toPublicDefinition } from '../src/modules/instrumentos/domain/form-definitions';
import type { FormDefinition } from '../src/modules/formularios/domain/types';

function definition(resultDisplay?: FormDefinition['resultDisplay']): FormDefinition {
  return {
    schemaVersion: 1, title: 'Teste', description: '', imageDataUrl: null, authors: [], resultDisplay,
    questions: [{ id: 'q1', prompt: 'Pergunta', type: 'two-options', alternatives: [
      { id: 'no', label: 'Não', score: 0 }, { id: 'yes', label: 'Sim', score: 1 },
    ] }], resultBands: [],
  };
}

test('resultDisplay ausente mantém o modo interpretação e exige faixas válidas', () => {
  const parsed = validateFormDefinition({ ...definition(), resultBands: [{ id: 'b', minScore: 0, maxScore: 100, risk: 'Resultado', description: '' }] });
  assert.equal(parsed.resultDisplay, undefined);
  assert.equal(definitionState(parsed), 'complete');
  assert.equal(definitionState(validateFormDefinition(definition())), 'incomplete');
});

test('modo score aceita formulário sem faixas e conserva faixas legadas inativas', () => {
  const parsed = validateFormDefinition({ ...definition('score'), resultBands: [{ id: 'legacy', minScore: 40, maxScore: 20, risk: 'Legado', description: 'preservar' }] });
  assert.equal(parsed.resultDisplay, 'score');
  assert.equal(definitionState(parsed), 'complete');
  assert.deepEqual(parsed.resultBands[0], { id: 'legacy', minScore: 40, maxScore: 20, risk: 'Legado', description: 'preservar' });
  assert.equal(questionsComplete(parsed, 'score'), true);
});

test('faixa decimal inativa é publicável em score, mas falha ao voltar para interpretação', () => {
  const scoreDefinition = validateFormDefinition({ ...definition('score'), resultBands: [{ id: 'legacy', minScore: 20.5, maxScore: 40, risk: 'Legado', description: '' }] });
  assert.equal(scoreDefinition.resultBands[0].minScore, 20.5);
  assert.equal(definitionState(scoreDefinition), 'complete');
  assert.throws(() => validateFormDefinition({ ...scoreDefinition, resultDisplay: 'interpretation' }), /FORM_INVALID_DEFINITION/);
});

test('parse rejeita modo de resultado desconhecido', () => {
  assert.throws(() => validateFormDefinition({ ...definition(), resultDisplay: 'raw' }), (error: unknown) => error instanceof FormDefinitionError && error.detail.includes('formato inesperado'));
});

test('faixas gerais inativas não tornam um formulário de domínios incompleto', () => {
  const base = definition('score');
  const parsed = validateFormDefinition({ ...base, questions: [],
    resultBands: [{ id: 'inactive', minScore: 20.5, maxScore: 15, risk: 'Legado', description: 'preservar' }],
    dimensions: [{ id: 'domain', name: 'Domínio', description: '', questions: base.questions, resultBands: [] }],
  });
  assert.equal(definitionState(parsed), 'complete');
  assert.equal(parsed.resultBands[0].description, 'preservar');
});

test('projeção pública de score sem faixa não inventa band opcional', () => {
  const publicDefinition = toPublicDefinition({ catalogKey: 'sem-faixa', title: 'Teste', description: '', definition: definition('score') });
  assert.equal(publicDefinition.resultDisplay, 'score');
  assert.deepEqual(publicDefinition.resultBands, []);
  assert.equal('band' in publicDefinition, false);
  assert.equal(publicDefinition.questionnaireStatus, 'ready');
});
