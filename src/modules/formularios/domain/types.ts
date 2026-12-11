export type FormStatus = 'unpublished' | 'published';
export type DefinitionState = 'incomplete' | 'complete';
export type { ResultDisplay } from '@/shared/lib/result-display';

export type FormQuestionType = 'two-options' | 'likert';

export type FormAlternative = {
  id: string;
  label: string;
  score: number | null;
};

export type FormAuthor = {
  id: string;
  name: string;
  institution: string;
  imageDataUrl?: string | null;
};

export type FormQuestion = {
  id: string;
  prompt: string;
  type: FormQuestionType;
  alternatives: FormAlternative[];
};

// Integer cutoffs on the real-valued percentage scale, not raw points.
// The first band includes zero; subsequent lower cutoffs are exclusive.
// Every upper cutoff is inclusive: [0,33], (33,66], (66,100].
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
  questions: FormQuestion[];
  resultBands: FormResultBand[];
};

export type FormDefinition = {
  schemaVersion: 1;
  title: string;
  description: string;
  imageDataUrl: string | null;
  authors: FormAuthor[];
  questions: FormQuestion[];
  resultBands: FormResultBand[];
  resultDisplay?: import('@/shared/lib/result-display').ResultDisplay;
  dimensions?: FormDimension[];
};

export type FormDetail = FormListItem & {
  definition: FormDefinition;
};

export type FormListItem = {
  id: string;
  catalogKey: string;
  title: string;
  description: string;
  status: FormStatus;
  definitionState: DefinitionState;
  createdAt: string;
  updatedAt: string;
  revision: number;
  // True once the form has been published at least once; its definition is then permanently frozen.
  everPublished: boolean;
};

export type ListFormsInput = {
  ownerId: string;
  search?: string;
  page: number;
  pageSize: number;
};

export type ListFormsResult = {
  items: FormListItem[];
  total: number;
  page: number;
  pageSize: number;
};

export type PublicFormListItem = {
  id: string;
  catalogKey: string;
  title: string;
  description: string;
  updatedAt: string;
};

export type PublicFormDetail = PublicFormListItem & {
  definition: FormDefinition;
  publishedRevision: number;
  publishedAt: string;
};

export type ListPublishedFormsInput = {
  search?: string;
  page: number;
  pageSize: number;
};

export type ListPublishedFormsResult = {
  items: PublicFormListItem[];
  total: number;
  publishedTotal: number;
  page: number;
  pageSize: number;
};
