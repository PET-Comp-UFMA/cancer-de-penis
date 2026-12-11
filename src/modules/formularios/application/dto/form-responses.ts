import type { FormStatus, DefinitionState } from '../../domain/types';
import type { ResultDisplay } from '@/shared/lib/result-display';

type FormQuestionResponse = {
  id: string;
  prompt: string;
  type: 'two-options' | 'likert';
  alternatives: Array<{ id: string; label: string; score: number | null }>;
};

type FormResultBandResponse = { id: string; minScore: number | null; maxScore: number | null; risk: string; description: string; color?: string };

export type FormDimensionResponse = {
  id: string;
  name: string;
  description: string;
  questions: FormQuestionResponse[];
  resultBands: FormResultBandResponse[];
  resultDisplay?: ResultDisplay;
};

export type FormDefinitionResponse = {
  schemaVersion: 1;
  title: string;
  description: string;
  imageDataUrl: string | null;
  authors: Array<{ id: string; name: string; institution: string; imageDataUrl?: string | null }>;
  questions: FormQuestionResponse[];
  resultBands: FormResultBandResponse[];
  dimensions?: FormDimensionResponse[];
};

export type AdminFormListItemResponse = {
  id: string;
  catalogKey: string;
  title: string;
  description: string;
  status: FormStatus;
  definitionState: DefinitionState;
  createdAt: string;
  updatedAt: string;
  revision: number;
  everPublished: boolean;
};

export type AdminFormDetailResponse = AdminFormListItemResponse & { definition: FormDefinitionResponse };
export type AdminFormListResponse = {
  items: AdminFormListItemResponse[];
  total: number;
  page: number;
  pageSize: number;
};

export type PublicFormListItemResponse = {
  id: string;
  catalogKey: string;
  title: string;
  description: string;
  updatedAt: string;
};

export type PublicFormDetailResponse = PublicFormListItemResponse & {
  definition: FormDefinitionResponse;
  publishedRevision: number;
  publishedAt: string;
};
export type PublicFormListResponse = {
  items: PublicFormListItemResponse[];
  total: number;
  publishedTotal: number;
  page: number;
  pageSize: number;
};
