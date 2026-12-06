import { workAuthors, type Author } from "@/modules/autores/domain/authors";
import type { FormDefinition as EditableFormDefinition } from "@/modules/formularios/domain/types";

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

const demoAuthorNames = new Set(["Chriss Taylor", "Jonshon Aliven", "Trikien Munaska", "Khabian Jerry"]);

function getPublicAuthors(catalogKey: string, authors: EditableFormDefinition["authors"]): readonly Author[] {
  const slug = normalizeFormSlug(catalogKey);
  const isOfficial = slug === "penrisk" || slug === "qualipen";
  if (isOfficial) {
    // Old published snapshots may have an empty or demonstration roster.
    const hasDemoAuthors = authors.every((author) => demoAuthorNames.has(author.name) && author.institution === "Internal Medicine");
    if (hasDemoAuthors) return workAuthors;
  }
  return authors.map((author) => {
    const position = isOfficial ? workAuthors.find((profile) => profile.name === author.name)?.imagePosition : undefined;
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
    resultBands: resultBands.map(projectBand),
  }));
  return {
    slug: normalizeFormSlug(value.catalogKey),
    catalogKey: value.catalogKey,
    title: value.title,
    description: value.description,
    heroImage: definition.imageDataUrl || "/rounded.svg",
    authors: getPublicAuthors(value.catalogKey, definition.authors),
    questions: definition.questions.map(projectQuestion),
    resultBands: definition.resultBands.map(projectBand),
    ...(dimensions?.length ? { dimensions } : {}),
    questionnaireStatus: definition.questions.length > 0 || dimensions?.some(({ questions }) => questions.length > 0)
      ? "ready"
      : "pending",
  };
}
