import type { FormDefinition } from '../src/modules/formularios/domain/types';

export const TEST_CATALOG_KEY = 'TESTE-E2E';

// Synthetic form used only to validate the scoring engine end-to-end (motor
// de pontuação / faixas). Not a real clinical instrument — do not treat its
// questions, weights or bands as PENRISK/QUALIPEN content.
export function testFormDefinition(): FormDefinition {
  function question(id: string, prompt: string) {
    return {
      id,
      prompt,
      type: 'two-options' as const,
      alternatives: [
        { id: `${id}-nao`, label: 'Não', score: 0 },
        { id: `${id}-sim`, label: 'Sim', score: 10 },
      ],
    };
  }
  return {
    schemaVersion: 1 as const,
    title: '[TESTE] Formulário de validação',
    description: 'Formulário sintético usado apenas para validar o motor de pontuação ponta a ponta. Não é um instrumento clínico real.',
    imageDataUrl: null,
    authors: [],
    questions: [
      question('q1', 'Pergunta de teste 1?'),
      question('q2', 'Pergunta de teste 2?'),
      question('q3', 'Pergunta de teste 3?'),
    ],
    // The parser/scorer uses continuous boundaries: the first band is [0, 33]
    // and the following bands are (33, 66] and (66, 100]. These are percentage
    // bands, not raw scores.
    resultBands: [
      { id: 'baixo', minScore: 0, maxScore: 33, risk: 'Risco Baixo', description: 'Faixa de teste: risco baixo.' },
      { id: 'moderado', minScore: 33, maxScore: 66, risk: 'Risco Médio', description: 'Faixa de teste: risco médio.' },
      { id: 'alto', minScore: 66, maxScore: 100, risk: 'Risco Alto', description: 'Faixa de teste: risco alto.' },
    ],
  };
}
