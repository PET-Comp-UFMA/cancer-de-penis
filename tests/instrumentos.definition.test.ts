import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toPublicDefinition } from '../src/modules/instrumentos/domain/form-definitions';
import { computeScore } from '../src/modules/instrumentos/domain/scoring';
import { computeEvaluationResult } from '../src/modules/avaliacoes/domain/scoring';
import { definitionState } from '../src/modules/formularios/application/service';
import type { FormDefinition as EditableFormDefinition } from '../src/modules/formularios/domain/types';
import { officialInstruments } from '../scripts/instrumentos-oficiais';
import { workAuthors } from '../src/modules/autores/domain/authors';
import { getDefaultResultBandColor, RESULT_BAND_COLORS } from '../src/shared/lib/result-band-color';

function instrument(catalogKey: string) {
  const found = officialInstruments().find((item) => item.catalogKey === catalogKey)!;
  return { editable: found.definition, definition: toPublicDefinition({ catalogKey, title: found.definition.title, description: found.definition.description, definition: found.definition }) };
}

test('defaults de cor reconhecem formas masculinas e femininas legadas', () => {
  assert.equal(getDefaultResultBandColor('Risco Baixo'), RESULT_BAND_COLORS.low);
  assert.equal(getDefaultResultBandColor('Risco BAIXA'), RESULT_BAND_COLORS.low);
  assert.equal(getDefaultResultBandColor('Risco Médio'), RESULT_BAND_COLORS.medium);
  assert.equal(getDefaultResultBandColor('Risco MEDIA'), RESULT_BAND_COLORS.medium);
  assert.equal(getDefaultResultBandColor('Risco Alto'), RESULT_BAND_COLORS.high);
  assert.equal(getDefaultResultBandColor('Risco ALTA'), RESULT_BAND_COLORS.high);
  assert.equal(getDefaultResultBandColor('moderado'), RESULT_BAND_COLORS.neutral);
  assert.equal(getDefaultResultBandColor('low'), RESULT_BAND_COLORS.neutral);
});

test('instrumentos oficiais são formulários comuns completos e publicáveis', () => {
  for (const { definition } of officialInstruments()) {
    assert.equal(definitionState(definition), 'complete');
    assert.match(definition.imageDataUrl ?? '', /^data:image\/jpeg;base64,/);
    assert.equal(definition.authors.length, 7);
    assert.deepEqual(definition.authors.map((author) => author.name), workAuthors.map((author) => author.name));
    assert.deepEqual(definition.authors.map((author) => author.institution), workAuthors.map((author) => author.specialty));
    assert.ok(definition.authors.every((author) => author.imageDataUrl?.startsWith(author.name === 'Almir Vieira Dibai Filho' ? 'data:image/png;base64,' : 'data:image/jpeg;base64,')));
  }
});

test('atualiza os autores de demonstração dos instrumentos publicados e preserva cadastros manuais', () => {
  const { editable } = instrument('PENRISK');
  const project = (catalogKey: string, authors: EditableFormDefinition['authors']) => toPublicDefinition({
    catalogKey, title: editable.title, description: editable.description, definition: { ...editable, authors },
  }).authors;
  const demo = [{ id: 'autor-1', name: 'Chriss Taylor', institution: 'Internal Medicine', imageDataUrl: null }];
  const custom = [{ id: 'autor-1', name: 'Pessoa de Teste', institution: 'Instituição', imageDataUrl: null }];
  assert.deepEqual(project('PENRISK', demo), workAuthors);
  assert.deepEqual(project('qualipen', demo), workAuthors);
  assert.deepEqual(project('qualipen', []), workAuthors);
  assert.deepEqual(project('outro-formulario', []), []);
  assert.deepEqual(project('PENRISK', custom), [{ name: 'Pessoa de Teste', specialty: 'Instituição', image: '' }]);
  assert.equal(project('outro-formulario', demo)[0].name, demo[0].name);
});

test('atualiza snapshots oficiais legados por nome e preserva imagens cadastradas', () => {
  const { editable } = instrument('PENRISK');
  const legacy = [
    { id: '1', name: 'Francisco ALÍPIO de Oliveira Santiago', institution: '', imageDataUrl: 'data:image/jpeg;base64,francisco' },
    { id: '2', name: 'Lucivalda Viegas de Almeida', institution: '', imageDataUrl: null },
    { id: '3', name: 'Leticia Padilha Mendes', institution: '', imageDataUrl: 'data:image/jpeg;base64,leticia' },
    { id: '4', name: 'Mariana Campos de Castro Ferreira', institution: '', imageDataUrl: null },
    { id: '5', name: 'Vinicio dos Santos Barros', institution: '', imageDataUrl: null },
    { id: '6', name: 'Plinio da Cunha Leal', institution: '', imageDataUrl: null },
  ];
  const authors = toPublicDefinition({
    catalogKey: 'PENRISK', title: editable.title, description: editable.description, definition: { ...editable, authors: legacy },
  }).authors;
  assert.deepEqual(authors.map((author) => author.name), workAuthors.map((author) => author.name));
  assert.equal(authors[0].specialty, workAuthors[0].specialty);
  assert.equal(authors[5].image, 'data:image/jpeg;base64,leticia');
  assert.equal(authors[6].image, '/autores/mariana-ferreira.jpg');
  assert.equal(authors[4].imagePosition, 'center 40%');
});

test('preserva roster oficial legado com instituição manual', () => {
  const { editable } = instrument('PENRISK');
  const authors = editable.authors.slice(1).map((author, index) => ({
    ...author,
    institution: index === 0 ? 'Instituição manual' : '',
  }));
  const publicAuthors = toPublicDefinition({
    catalogKey: 'PENRISK', title: editable.title, description: editable.description, definition: { ...editable, authors },
  }).authors;
  assert.equal(publicAuthors.length, 6);
  assert.equal(publicAuthors[0].name, editable.authors[1].name);
  assert.equal(publicAuthors[0].specialty, 'Instituição manual');
});

test('PENRISK is a 13-question Sim/Não instrument with standard bands', () => {
  const { definition } = instrument('PENRISK');
  assert.equal(definition.questions.length, 13);
  assert.ok(definition.questions.every((question) => question.answerType === 'single-choice'));
  const answers = (suffix: string) => definition.questions.map((question) => ({ questionId: question.id, optionId: `${question.id}-${suffix}` }));
  assert.equal(computeScore(definition, answers('nao')).percentage, 0);
  assert.equal(computeScore(definition, answers('nao')).band.risk, 'Risco Baixo');
  assert.equal(computeScore(definition, answers('sim')).score, 13);
  assert.equal(computeScore(definition, answers('sim')).percentage, 100);
  assert.equal(computeScore(definition, answers('sim')).band.risk, 'Risco Alto');
  const intermediate = computeScore(definition, definition.questions.map((question, index) => ({
    questionId: question.id,
    optionId: `${question.id}-${index < 6 ? 'sim' : 'nao'}`,
  })));
  assert.equal(intermediate.percentage, 6 / 13 * 100);
  assert.equal(intermediate.band.risk, 'Risco Médio');
});

test('PENRISK: all 8192 answer combinations follow the configured scores and bands', () => {
  const { definition } = instrument('PENRISK');
  const percentages = new Set<number>();
  for (let mask = 0; mask < 2 ** definition.questions.length; mask += 1) {
    let yesCount = 0;
    const answers = definition.questions.map((question, index) => {
      const yes = (mask & (1 << index)) !== 0;
      if (yes) yesCount += 1;
      return { questionId: question.id, optionId: `${question.id}-${yes ? 'sim' : 'nao'}` };
    });
    const result = computeScore(definition, answers);
    const expected = yesCount / 13 * 100;
    assert.ok(Math.abs(result.percentage - expected) < 1e-12);
    assert.equal(result.band.risk, expected <= 33 ? 'Risco Baixo' : expected <= 66 ? 'Risco Médio' : 'Risco Alto');
    percentages.add(result.percentage);
  }
  assert.equal(percentages.size, 14);
  // 77% occurs only with ten affirmative answers under the current rule.
  assert.equal(Math.round(10 / 13 * 100), 77);
});

test('engine rejects incomplete and invalid PENRISK answers', () => {
  const { definition } = instrument('PENRISK');
  assert.throws(() => computeScore(definition, []), /SCORE_INCOMPLETE_ANSWERS/);
  assert.throws(() => computeScore(definition, definition.questions.map((question) => ({ questionId: question.id, optionId: 'maybe' }))), /SCORE_INVALID_ANSWER/);
});

test('QUALIPEN has 24 ordered Likert questions grouped into scoring domains', () => {
  const { definition } = instrument('QUALIPEN');
  const questions = definition.dimensions!.flatMap((dimension) => dimension.questions)
    .toSorted((left, right) => Number(left.id.slice(1)) - Number(right.id.slice(1)));
  assert.deepEqual(definition.questions, []);
  assert.equal(definition.resultDisplay, 'score');
  assert.deepEqual(definition.dimensions!.map(({ name, questions: domainQuestions }) => [name, domainQuestions.length]), [
    ['Sintomas', 14], ['Função sexual', 6], ['Suporte social', 4],
  ]);
  assert.equal(questions.length, 24);
  assert.ok(questions.every((question) => question.answerType === 'likert'));
  assert.deepEqual(questions.map((question) => question.prompt), [
    'Percebi algum sangramento no meu pênis no último mês.',
    'Senti mau cheiro no meu pênis no último mês.',
    'Senti alguma dificuldade ou incômodo para urinar no último mês.',
    'Senti dor ou desconforto no meu pênis no último mês.',
    'Observei algum inchaço na minha região genital ou virilha no último mês.',
    'Senti cansaço ou falta de energia para realizar minhas atividades do dia a dia no último mês.',
    'Senti alguma dificuldade para ter ou manter ereção no último mês.',
    'A doença afetou o meu desejo sexual no último mês.',
    'Senti vergonha ou insegurança em relação a minha vida sexual no último mês.',
    'A doença prejudicou a forma como eu me relaciono sexualmente com minha parceira ou parceiro no último mês.',
    'Senti que a minha masculinidade foi afetada pela doença no último mês.',
    'A doença afetou o meu prazer sexual no último mês.',
    'Eu me senti triste ou desanimado por causa da doença no último mês.',
    'Senti medo em relação à doença ou ao futuro no último mês.',
    'Senti vergonha ou constrangimento por causa da doença no último mês.',
    'A doença afetou a minha autoestima ou confiança no último mês.',
    'Eu me senti ansioso por causa da doença no último mês.',
    'Eu me senti estressado por causa da doença no último mês.',
    'A doença dificultou minha convivência com familiares e amigos no último mês.',
    'Não recebi apoio da minha família e amigos para lidar com a doença no último mês.',
    'Evitei atividades sociais (por exemplo, sair de casa, ir à igreja, ir à casa de um parente) por causa da doença no último mês.',
    'Tive dificuldades para acessar serviços de saúde para consultas e exames no último mês.',
    'Evitei praticar exercícios físicos ou esportes (por exemplo, caminhadas, corridas, futebol) por causa da doença no último mês.',
    'A doença afetou minha capacidade de trabalhar ou de manter minha rotina no último mês.',
  ]);
  assert.deepEqual(questions[0].options?.map((option) => [option.label, option.score]), [
    ['Discordo totalmente', -2], ['Discordo um pouco', -1], ['Nem discordo, nem concordo', 0],
    ['Concordo um pouco', 1], ['Concordo totalmente', 2],
  ]);
  const domainAnswers = (domainIndex: number, optionId: string) => definition.dimensions![domainIndex].questions.map((question) => ({ questionId: question.id, optionId }));
  assert.equal(computeEvaluationResult({ ...definition.dimensions![0], resultDisplay: 'score' }, domainAnswers(0, 'discordo-totalmente')).score, -28);
  assert.equal(computeEvaluationResult({ ...definition.dimensions![1], resultDisplay: 'score' }, domainAnswers(1, 'concordo-totalmente')).score, 12);
  assert.equal(computeEvaluationResult({ ...definition.dimensions![2], resultDisplay: 'score' }, domainAnswers(2, 'neutro')).score, 0);
});

test('published definitions preserve the visual distinction between options and Likert', () => {
  const definition: EditableFormDefinition = {
    schemaVersion: 1,
    title: 'Teste',
    description: '',
    imageDataUrl: null,
    authors: [],
    questions: [
      {
        id: 'options',
        prompt: 'Opções',
        type: 'two-options',
        alternatives: [
          { id: 'yes', label: 'Sim', score: 1 },
          { id: 'no', label: 'Não', score: 0 },
        ],
      },
      {
        id: 'likert',
        prompt: 'Likert',
        type: 'likert',
        alternatives: [
          { id: 'disagree', label: 'Discordo', score: -1 },
          { id: 'agree', label: 'Concordo', score: 1 },
        ],
      },
    ],
    resultBands: [],
  };
  const publicDefinition = toPublicDefinition({ catalogKey: 'TESTE', title: 'Teste', description: '', definition });
  assert.equal(publicDefinition.questions[0].answerType, 'single-choice');
  assert.equal(publicDefinition.questions[1].answerType, 'likert');
});

test('published domains retain their own questions and bands', () => {
  const { editable } = instrument('PENRISK');
  const definition = toPublicDefinition({
    catalogKey: 'formulario-teste',
    title: 'Formulário teste',
    description: '',
    definition: {
      ...editable,
      questions: [],
      resultBands: [],
      dimensions: [{ id: 'dominio', name: 'Domínio de teste', description: '', questions: editable.questions, resultBands: editable.resultBands }],
    },
  });

  assert.equal(definition.questionnaireStatus, 'ready');
  assert.deepEqual(definition.questions, []);
  assert.deepEqual(definition.resultBands, []);
  assert.equal(definition.dimensions?.[0]?.name, 'Domínio de teste');
  assert.equal(definition.dimensions?.[0]?.questions[0]?.answerType, 'single-choice');
  assert.deepEqual(definition.dimensions?.[0]?.resultBands, editable.resultBands);
});

test('public definition preserves optional band colors in general and domains', () => {
  const { editable } = instrument('PENRISK');
  const definition = toPublicDefinition({
    catalogKey: 'cores', title: editable.title, description: editable.description,
    definition: { ...editable, resultBands: [{ ...editable.resultBands[0], color: '#015D67' }], dimensions: [{
      id: 'd1', name: 'D1', description: '', questions: editable.questions,
      resultBands: [{ ...editable.resultBands[0], color: '#FFEE8D' }],
    }] },
  });
  assert.equal(definition.resultBands[0].color, '#015D67');
  assert.equal(definition.dimensions?.[0].resultBands[0].color, '#FFEE8D');
});
