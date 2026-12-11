import { workAuthors, type Author } from "@/modules/autores/domain/authors";
import type { FormDefinition as EditableFormDefinition } from "@/modules/formularios/domain/types";
import { continuousResultBands } from "@/shared/lib/result-bands";
import type { ResultDisplay } from "@/shared/lib/result-display";

export type FormQuestion = {
  id: string;
  prompt: string;
  answerType: "single-choice" | "likert";
  options?: readonly { id: string; label: string; score: number | null }[];
};

export type FormResultBand = {
  id: string;
  minScore: number | null;
  maxScore: number | null;
  risk: string;
  description: string;
  color?: string;
};

export type FormDimension = {
  id: string;
  name: string;
  description: string;
  questions: readonly FormQuestion[];
  resultBands: readonly FormResultBand[];
};

export type FormDefinition = {
  slug: string;
  catalogKey: string;
  title: string;
  description: string;
  heroImage: string;
  authors: readonly Author[];
  questions: readonly FormQuestion[];
  resultBands: readonly FormResultBand[];
  resultDisplay?: ResultDisplay;
  dimensions?: readonly FormDimension[];
  questionnaireStatus: "ready" | "pending";
};

export function normalizeFormSlug(value: string) {
  return value.trim().toLocaleLowerCase();
}

export function getFormBasePath(form: Pick<FormDefinition, "slug">) {
  return `/tela-avaliacao/${form.slug}`;
}

export function getFormQuestionnairePath(form: Pick<FormDefinition, "slug">) {
  return `${getFormBasePath(form)}/formulario`;
}

export function getFormAuthorsPath(form: Pick<FormDefinition, "slug">) {
  return `${getFormBasePath(form)}/autores`;
}

export function getFormResultPath(form: Pick<FormDefinition, "slug">) {
  return `${getFormBasePath(form)}/resultado`;
}

const legacyOfficialAuthorNames = [
  "Francisco Alípio de Oliveira Santiago",
  "Lucivalda Viegas de Almeida",
  "Leticia Padilha Mendes",
  "Mariana Campos de Castro Ferreira",
  "Vinicio dos Santos Barros",
  "Plinio da Cunha Leal",
];
const demoAuthorNames = new Set(["Chriss Taylor", "Jonshon Aliven", "Trikien Munaska", "Khabian Jerry"]);

function normalizeAuthorName(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase();
}

function isLegacyOfficialRoster(authors: EditableFormDefinition["authors"]) {
  if (authors.length !== legacyOfficialAuthorNames.length || authors.some((author) => author.institution !== "")) return false;
  const names = new Set(authors.map((author) => normalizeAuthorName(author.name)));
  return names.size === legacyOfficialAuthorNames.length
    && legacyOfficialAuthorNames.every((name) => names.has(normalizeAuthorName(name)));
}

function replaceLegacyOfficialAuthors(authors: EditableFormDefinition["authors"]): readonly Author[] {
  return workAuthors.map((profile) => {
    const legacyAuthor = authors.find((author) => normalizeAuthorName(author.name) === normalizeAuthorName(profile.name));
    return {
      ...profile,
      ...(legacyAuthor?.imageDataUrl ? { image: legacyAuthor.imageDataUrl } : {}),
    };
  });
}

function getPublicAuthors(catalogKey: string, authors: EditableFormDefinition["authors"]): readonly Author[] {
  const slug = normalizeFormSlug(catalogKey);
  const isOfficial = slug === "penrisk" || slug === "qualipen";
  if (isOfficial) {
    // Old published snapshots may have an empty or demonstration roster.
    const hasDemoAuthors = authors.every((author) => demoAuthorNames.has(author.name) && author.institution === "Internal Medicine");
    if (hasDemoAuthors) return workAuthors;
  }
  if (isOfficial && isLegacyOfficialRoster(authors)) return replaceLegacyOfficialAuthors(authors);
  return authors.map((author) => {
    const position = isOfficial
      ? workAuthors.find((profile) => normalizeAuthorName(profile.name) === normalizeAuthorName(author.name))?.imagePosition
      : undefined;
    return {
      name: author.name,
      ...(author.institution ? { specialty: author.institution } : {}),
      ...(position ? { imagePosition: position } : {}),
      image: author.imageDataUrl ?? "",
    };
  });
}

function projectQuestion(question: EditableFormDefinition["questions"][number]): FormQuestion {
  return {
    id: question.id,
    prompt: question.prompt,
    answerType: question.type === "likert" ? "likert" : "single-choice",
    options: question.alternatives.map(({ id, label, score }) => ({ id, label, score })),
  };
}

function projectBand(band: EditableFormDefinition["resultBands"][number]): FormResultBand {
  const { id, minScore, maxScore, risk, description, color } = band;
  return { id, minScore, maxScore, risk, description, ...(color === undefined ? {} : { color }) };
}

export function toPublicDefinition(value: {
  catalogKey: string;
  title: string;
  description: string;
  definition: EditableFormDefinition;
}): FormDefinition {
  const { definition } = value;
  const dimensions = definition.dimensions?.map(({ id, name, description, questions, resultBands }) => ({
    id,
    name,
    description,
    questions: questions.map(projectQuestion),
    resultBands: (definition.resultDisplay === 'score' ? resultBands : continuousResultBands(resultBands)).map(projectBand),
  }));
  return {
    slug: normalizeFormSlug(value.catalogKey),
    catalogKey: value.catalogKey,
    title: value.title,
    description: value.description,
    heroImage: definition.imageDataUrl || "/rounded.svg",
    authors: getPublicAuthors(value.catalogKey, definition.authors),
    questions: definition.questions.map(projectQuestion),
    resultBands: (definition.resultDisplay === 'score' ? definition.resultBands : continuousResultBands(definition.resultBands)).map(projectBand),
    ...(dimensions?.length ? { dimensions } : {}),
    ...(definition.resultDisplay === undefined ? {} : { resultDisplay: definition.resultDisplay }),
    questionnaireStatus: definition.questions.length > 0 || dimensions?.some(({ questions }) => questions.length > 0)
      ? "ready"
      : "pending",
  };
}
