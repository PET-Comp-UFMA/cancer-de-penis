import { test } from "node:test";
import assert from "node:assert/strict";
import { definitionState, FormDefinitionError, validateFormDefinition } from "../src/modules/formularios/application/service";
import type { FormDefinition } from "../src/modules/formularios/domain/types";
import { slugCandidates, slugify } from "../src/modules/formularios/domain/slug";
import { cleanAuthorName, isValidAuthorName } from "../src/modules/formularios/domain/author-name";
import { TEXT_LIMITS } from "../src/modules/formularios/domain/limits";
import { resultBandsComplete } from "../src/modules/formularios/domain/completeness";
import { normalizeStoredFormResultBands } from "../src/modules/formularios/domain/normalize-result-bands";

function completeDefinition(): FormDefinition {
  return {
    schemaVersion: 1,
    title: "Instrumento de teste",
    description: "Descrição opcional",
    imageDataUrl: null,
    authors: [{ id: "author-1", name: "Autora", institution: "IES" }],
    questions: [{
      id: "question-1",
      prompt: "Pergunta válida",
      type: "two-options",
      alternatives: [
        { id: "alternative-1", label: "Não", score: 0 },
        { id: "alternative-2", label: "Sim", score: 1 },
      ],
    }],
    resultBands: [{ id: "band-1", minScore: 0, maxScore: 100, risk: "Resultado", description: "" }],
  };
}

test("aceita rascunho estruturalmente válido, mas incompleto", () => {
  const draft = completeDefinition();
  draft.title = "";
  draft.questions[0].alternatives[0].label = "";
  draft.questions[0].alternatives[0].score = null;
  const normalized = validateFormDefinition(draft);

  assert.equal(definitionState(normalized), "incomplete");
});

test("só marca a definição como completa quando perguntas e faixas estão preenchidas", () => {
  const normalized = validateFormDefinition(completeDefinition());
  assert.equal(definitionState(normalized), "complete");

  normalized.resultBands[0].maxScore = null;
  assert.equal(definitionState(normalized), "incomplete");
});

test("aceita payload misto e preserva dimensões explicitamente vazias", () => {
  const mixed = completeDefinition();
  mixed.dimensions = [{
    id: "dimension-1", name: "Sintomas", description: "",
    questions: [{ id: "dimension-question-1", prompt: "Pergunta da dimensão", type: "two-options",
      alternatives: [{ id: "dimension-a", label: "Não", score: 0 }, { id: "dimension-b", label: "Sim", score: 1 }] }],
    resultBands: [],
  }];
  assert.deepEqual(validateFormDefinition(mixed).dimensions, mixed.dimensions);
  assert.deepEqual(validateFormDefinition({ ...completeDefinition(), dimensions: [] }).dimensions, []);
  assert.equal("dimensions" in validateFormDefinition(completeDefinition()), false);
});

test("exige nome e perguntas completas nas novas dimensões, mas permite faixas em rascunho", () => {
  const unnamed = completeDefinition();
  unnamed.dimensions = [{ id: "dimension-1", name: "", description: "", questions: [], resultBands: [] }];
  assert.throws(() => validateFormDefinition(unnamed), /FORM_INVALID_DEFINITION/);

  const incompleteQuestion = completeDefinition();
  incompleteQuestion.dimensions = [{ id: "dimension-1", name: "Sintomas", description: "", questions: [{
    id: "question-1", prompt: "", type: "two-options",
    alternatives: [{ id: "a", label: "Não", score: null }, { id: "b", label: "Sim", score: 1 }],
  }], resultBands: [] }];
  assert.throws(() => validateFormDefinition(incompleteQuestion), /FORM_INVALID_DEFINITION/);
});

test("mantém o limite global de perguntas entre legado e dimensões", () => {
  const definition = completeDefinition();
  definition.questions = Array.from({ length: 500 }, (_, index) => ({
    id: `question-${index}`, prompt: `Pergunta ${index}`, type: "two-options" as const,
    alternatives: [{ id: `a-${index}`, label: "Não", score: 0 }, { id: `b-${index}`, label: "Sim", score: 1 }],
  }));
  definition.dimensions = [{ id: "dimension-1", name: "Sintomas", description: "", questions: [{
    id: "dimension-question-1", prompt: "Pergunta", type: "two-options",
    alternatives: [{ id: "da", label: "Não", score: 0 }, { id: "db", label: "Sim", score: 1 }],
  }], resultBands: [] }];
  assert.throws(() => validateFormDefinition(definition), /FORM_INVALID_DEFINITION/);
});

test("preserva os mínimos de alternativas por tipo", () => {
  const twoOptions = completeDefinition();
  twoOptions.questions[0].alternatives.pop();
  assert.throws(() => validateFormDefinition(twoOptions), /FORM_INVALID_DEFINITION/);

  const likert = completeDefinition();
  likert.questions[0] = {
    ...likert.questions[0],
    type: "likert",
    alternatives: [
      { id: "alternative-1", label: "A", score: 1 },
      { id: "alternative-2", label: "B", score: 2 },
    ],
  };
  assert.throws(() => validateFormDefinition(likert), /FORM_INVALID_DEFINITION/);
});

test("rejeita IDs duplicados dentro de uma coleção", () => {
  const duplicate = completeDefinition();
  duplicate.questions[0].alternatives[1].id = duplicate.questions[0].alternatives[0].id;
  assert.throws(() => validateFormDefinition(duplicate), /FORM_INVALID_DEFINITION/);
});

test("fotos de autores são opcionais e validadas como imagem", () => {
  const withoutPhoto = validateFormDefinition(completeDefinition());
  assert.equal(withoutPhoto.authors[0].imageDataUrl, null);

  const withPhoto = completeDefinition();
  withPhoto.authors[0].imageDataUrl = "data:image/jpeg;base64,/9j/4AAQ";
  assert.equal(validateFormDefinition(withPhoto).authors[0].imageDataUrl, "data:image/jpeg;base64,/9j/4AAQ");

  const notAnImage = completeDefinition();
  notAnImage.authors[0].imageDataUrl = "javascript:alert(1)";
  assert.throws(() => validateFormDefinition(notAnImage), /FORM_INVALID_DEFINITION/);

  const tooLarge = completeDefinition();
  tooLarge.authors[0].imageDataUrl = `data:image/png;base64,${"A".repeat(500_000)}`;
  assert.throws(() => validateFormDefinition(tooLarge), /FORM_INVALID_DEFINITION/);
});

test("endereço público é gerado a partir do nome do formulário", () => {
  assert.equal(slugify("Teste publicar"), "teste-publicar");
  assert.equal(slugify("  Avaliação de Risco (cópia)  "), "avaliacao-de-risco-copia");
  assert.equal(slugify("QUALIPEN"), "qualipen");
  assert.equal(slugify("!!!"), "formulario");
  assert.ok(slugify("a".repeat(200)).length <= 60);
  const next = slugCandidates("PENRISK");
  assert.deepEqual([next(1), next(2), next(3)], ["penrisk", "penrisk-2", "penrisk-3"]);
  assert.equal(slugCandidates("Tela Avaliação")(1), "tela-avaliacao-2");
});

function reason(definition: unknown) {
  try {
    validateFormDefinition(definition);
  } catch (error) {
    assert.ok(error instanceof FormDefinitionError);
    assert.equal(error.message, "FORM_INVALID_DEFINITION");
    return error.detail;
  }
  assert.fail("era esperado um erro de validação");
}

test("erros de validação dizem qual campo corrigir", () => {
  const outOfRange = completeDefinition();
  outOfRange.resultBands[0].maxScore = 150;
  assert.equal(reason(outOfRange), 'Na faixa 1, "Até" (150) precisa estar entre 0 e 100%.');

  const inverted = completeDefinition();
  inverted.resultBands[0].minScore = 60;
  inverted.resultBands[0].maxScore = 20;
  assert.equal(reason(inverted), 'Na faixa 1, "De" (60%) está maior que "Até" (20%).');

  const longPrompt = completeDefinition();
  longPrompt.questions[0].prompt = "x".repeat(TEXT_LIMITS.question + 1);
  assert.equal(reason(longPrompt), `O texto da pergunta 1 passou do limite de ${TEXT_LIMITS.question} caracteres (tem ${TEXT_LIMITS.question + 1}).`);

  const fewAlternatives = completeDefinition();
  fewAlternatives.questions[0] = { ...fewAlternatives.questions[0], type: "likert" };
  assert.equal(reason(fewAlternatives), "A pergunta 1 precisa de pelo menos 3 alternativas.");

  const badPhoto = completeDefinition();
  badPhoto.authors[0].imageDataUrl = "data:text/html;base64,AAAA";
  assert.equal(reason(badPhoto), "A foto do autor 1 precisa ser uma imagem PNG, JPEG, WebP ou GIF.");

  assert.match(reason({ ...completeDefinition(), schemaVersion: 2 }) ?? "", /formato inesperado/);
});

test("nome do autor aceita só letras (com acento), espaços, apóstrofo e ponto", () => {
  assert.ok(isValidAuthorName("Maria José da Conceição"));
  assert.ok(isValidAuthorName("Ângela Müller"));
  assert.ok(isValidAuthorName(""));
  for (const good of ["Dr. Silva", "D'Ávila", "D’Ávila", "J. R. R. Tolkien"]) assert.ok(isValidAuthorName(good), good);
  for (const bad of ["Ana 2", "João!", "Ana-Clara", "maria@ufma", "Silva, J."]) assert.equal(isValidAuthorName(bad), false, bad);
  assert.equal(cleanAuthorName("Dr. João2! D'Ávila#"), "Dr. João D'Ávila");

  const withDigit = completeDefinition();
  withDigit.authors[0].name = "Autora 1";
  assert.equal(reason(withDigit), "O nome do autor 1 só pode ter letras, espaços, apóstrofo e ponto.");
});

test("cada campo de texto tem um limite de caracteres", () => {
  const atLimit = completeDefinition();
  atLimit.title = "t".repeat(TEXT_LIMITS.title);
  atLimit.description = "d".repeat(TEXT_LIMITS.description);
  atLimit.authors[0].name = "a".repeat(TEXT_LIMITS.authorName);
  atLimit.authors[0].institution = "i".repeat(TEXT_LIMITS.institution);
  atLimit.questions[0].prompt = "p".repeat(TEXT_LIMITS.question);
  atLimit.questions[0].alternatives[0].label = "l".repeat(TEXT_LIMITS.alternative);
  atLimit.resultBands[0].risk = "r".repeat(TEXT_LIMITS.risk);
  atLimit.resultBands[0].description = "b".repeat(TEXT_LIMITS.bandDescription);
  assert.doesNotThrow(() => validateFormDefinition(atLimit));

  const longTitle = completeDefinition();
  longTitle.title = "t".repeat(TEXT_LIMITS.title + 1);
  assert.equal(reason(longTitle), `O nome do formulário passou do limite de ${TEXT_LIMITS.title} caracteres (tem ${TEXT_LIMITS.title + 1}).`);

  const longRisk = completeDefinition();
  longRisk.resultBands[0].risk = "r".repeat(TEXT_LIMITS.risk + 1);
  assert.match(reason(longRisk) ?? "", /^O resultado da faixa 1 passou do limite/);
});

test('valida e canonicaliza a cor opcional das faixas', () => {
  const definition = completeDefinition();
  definition.resultBands[0].color = '#aBc123';
  assert.equal(validateFormDefinition(definition).resultBands[0].color, '#ABC123');

  for (const color of [null, '#abc12', '#abcd1', 'red', 'javascript:alert(1)', 123]) {
    const source = completeDefinition();
    assert.throws(() => validateFormDefinition({ ...source, resultBands: [{ ...source.resultBands[0], color }] }), /FORM_INVALID_DEFINITION/);
  }
  assert.equal('color' in validateFormDefinition(completeDefinition()).resultBands[0], false);
});

test('faixas contínuas cobrem decimais com cortes inteiros e extremos fixos', () => {
  const definition = completeDefinition();
  definition.resultBands = [[0, 20], [20, 50], [50, 100]].map(([minScore, maxScore], index) => ({
    id: `band-${index}`, minScore, maxScore, risk: `Faixa ${index}`, description: '',
  }));
  assert.equal(definitionState(validateFormDefinition(definition)), 'complete');
  for (const bounds of [[[0, 20.5], [21.5, 100]], [[0, 20], [21, 100]], [[1, 100]], [[0, 99]]]) {
    const invalid = { ...definition, resultBands: bounds.map(([minScore, maxScore], index) => ({
      id: `band-${index}`, minScore, maxScore, risk: `Faixa ${index}`, description: '',
    })) };
    assert.equal(resultBandsComplete(invalid), false);
    assert.throws(() => validateFormDefinition(invalid), /FORM_INVALID_DEFINITION/);
  }
});

test('normaliza apenas leituras legadas completas, preservando limites superiores e conteúdo', () => {
  const legacy = completeDefinition();
  legacy.resultBands = [[0, 33], [34, 66], [67, 100]].map(([minScore, maxScore], index) => ({
    id: `legacy-${index}`, minScore, maxScore, risk: `Faixa ${index}`, description: 'Preservar', color: '#123456',
  }));
  const before = structuredClone(legacy);
  const normalized = normalizeStoredFormResultBands(legacy);
  assert.deepEqual(normalized.resultBands.map(({ minScore, maxScore }) => [minScore, maxScore]), [[0, 33], [33, 66], [66, 100]]);
  assert.deepEqual(normalized.resultBands.map(({ id, risk, description, color }) => ({ id, risk, description, color })),
    legacy.resultBands.map(({ id, risk, description, color }) => ({ id, risk, description, color })));
  assert.deepEqual(legacy, before);
  assert.equal(definitionState(normalized), 'complete');
  assert.throws(() => validateFormDefinition(legacy), /FORM_INVALID_DEFINITION/);
  const gap = { ...legacy, resultBands: [legacy.resultBands[0], { ...legacy.resultBands[2], minScore: 60 }] };
  assert.deepEqual(normalizeStoredFormResultBands(gap).resultBands, gap.resultBands);
  assert.equal(definitionState(normalizeStoredFormResultBands(gap)), 'incomplete');
});
