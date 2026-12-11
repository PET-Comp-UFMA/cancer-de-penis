import { definitionState, validateFormDefinition } from '../src/modules/formularios/application/service';
import type { FormDefinition, FormDimension, FormQuestion } from '../src/modules/formularios/domain/types';
import { qualipenPrompts } from './instrumentos-oficiais';

export const QUALIPEN_DOMAIN_SPECS = [
  { id: 'sintomas', name: 'Sintomas', questionIds: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q13', 'q14', 'q15', 'q16', 'q17', 'q18', 'q23', 'q24'], minScore: -28, maxScore: 28 },
  { id: 'funcao-sexual', name: 'Função sexual', questionIds: ['q7', 'q8', 'q9', 'q10', 'q11', 'q12'], minScore: -12, maxScore: 12 },
  { id: 'suporte-social', name: 'Suporte social', questionIds: ['q19', 'q20', 'q21', 'q22'], minScore: -8, maxScore: 8 },
] as const;

export type QualipenUpgradeConflict = { code: string; questionId?: string; detail: string };
export type QualipenUpgradeResult = {
  definition: FormDefinition;
  conflicts: QualipenUpgradeConflict[];
  changed: boolean;
};

const canonicalIds = new Set(QUALIPEN_DOMAIN_SPECS.flatMap(({ questionIds }) => questionIds));

function questionByCanonicalKey(questions: readonly FormQuestion[]) {
  const result = new Map<string, FormQuestion>();
  const used = new Set<FormQuestion>();
  for (const id of canonicalIds) {
    const byId = questions.find((question) => question.id === id && question.prompt.trim() === canonicalQuestionPrompts.get(id));
    if (byId && !used.has(byId)) { result.set(id, byId); used.add(byId); continue; }
  }
  // A legacy export may have reordered IDs. Prompt matching is deliberately
  // exact: it cannot silently classify an unknown/manual question.
  const prompts = new Map(questions.map((question) => [question.prompt.trim(), question]));
  for (const id of canonicalIds) {
    if (result.has(id)) continue;
    const expected = canonicalQuestionPrompts.get(id);
    const match = expected === undefined ? undefined : prompts.get(expected);
    if (match && !used.has(match)) { result.set(id, match); used.add(match); }
  }
  return { result, used };
}

// Kept in this helper so the migration can recognize a reordered legacy form
// without importing or duplicating database data.
const canonicalQuestionPrompts = new Map(qualipenPrompts.map((prompt, index) => [`q${index + 1}`, prompt]));

type LegacyDimensionMetadata = Pick<FormDimension, 'description' | 'resultBands'>;

function sameIds(left: readonly string[], right: readonly string[]) {
  return left.length === right.length && left.every((id) => right.includes(id));
}

function canonicalQuestionId(question: FormQuestion, questions: Map<string, FormQuestion>) {
  for (const [id, canonical] of questions) {
    if (canonical === question) return id;
  }
  return [...questions].find(([id, canonical]) => id === question.id && canonical.prompt.trim() === question.prompt.trim())?.[0]
    ?? [...questions].find(([, canonical]) => canonical.prompt.trim() === question.prompt.trim())?.[0];
}

function legacyDimensionMetadata(old: FormDefinition, questions: Map<string, FormQuestion>, conflicts: QualipenUpgradeConflict[]) {
  const metadata = new Map<string, LegacyDimensionMetadata>();
  for (const dimension of old.dimensions ?? []) {
    const questionIds = dimension.questions.map((question) => canonicalQuestionId(question, questions));
    const target = questionIds.every((id): id is string => id !== undefined)
      ? QUALIPEN_DOMAIN_SPECS.find(({ questionIds: expected }) => sameIds(expected, questionIds))
      : undefined;
    const targetId = target?.id;
    if (!targetId || metadata.has(targetId)) {
      conflicts.push({
        code: 'UNMAPPABLE_LEGACY_DOMAIN_METADATA',
        detail: `Metadados da dimensão legada não podem ser associados com segurança: ${dimension.id}`,
      });
      continue;
    }
    metadata.set(targetId, { description: dimension.description, resultBands: dimension.resultBands });
  }
  return metadata;
}

function dimensions(questions: Map<string, FormQuestion>, old: FormDefinition, metadata: Map<string, LegacyDimensionMetadata>): FormDimension[] {
  return QUALIPEN_DOMAIN_SPECS.map((spec) => ({
    id: spec.id,
    name: spec.name,
    description: metadata.get(spec.id)?.description ?? '',
    questions: spec.questionIds.map((id) => questions.get(id)!),
    // Legacy interpretation bands are retained inside each scope as inactive
    // configuration. Score mode ignores them, but the upgrade must not erase
    // an administrator's existing interpretation text.
    resultBands: metadata.get(spec.id)?.resultBands ?? old.resultBands,
  }));
}

export function upgradeQualipenDefinition(input: FormDefinition): QualipenUpgradeResult {
  const allQuestions = [...input.questions, ...(input.dimensions ?? []).flatMap((item) => item.questions)];
  const { result, used } = questionByCanonicalKey(allQuestions);
  const conflicts: QualipenUpgradeConflict[] = [];
  for (const question of allQuestions) {
    if (!used.has(question)) conflicts.push({ code: 'UNKNOWN_MANUAL_QUESTION', questionId: question.id, detail: `Pergunta manual desconhecida: ${question.id}` });
  }
  for (const id of canonicalIds) if (!result.has(id)) conflicts.push({ code: 'MISSING_CANONICAL_QUESTION', questionId: id, detail: `Pergunta oficial ausente: ${id}` });
  const metadata = legacyDimensionMetadata(input, result, conflicts);
  if (conflicts.length > 0) return { definition: input, conflicts, changed: false };

  const upgraded: FormDefinition = {
    ...input,
    questions: [],
    resultBands: input.resultBands,
    resultDisplay: 'score',
    dimensions: dimensions(result, input, metadata),
  };
  const normalized = validateFormDefinition(upgraded);
  return { definition: normalized, conflicts, changed: JSON.stringify(normalized) !== JSON.stringify(input) };
}

export function isQualipenDomainDefinition(definition: FormDefinition) {
  return definition.resultDisplay === 'score'
    && definition.questions.length === 0
    && definition.dimensions?.map(({ id }) => id).join(',') === QUALIPEN_DOMAIN_SPECS.map(({ id }) => id).join(',')
    && definition.dimensions.every((dimension, index) => dimension.name === QUALIPEN_DOMAIN_SPECS[index].name
      && dimension.questions.length === QUALIPEN_DOMAIN_SPECS[index].questionIds.length
      && dimension.questions.every((question, questionIndex) => question.prompt.trim() === canonicalQuestionPrompts.get(QUALIPEN_DOMAIN_SPECS[index].questionIds[questionIndex])));
}

export { definitionState };
