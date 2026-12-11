export type EvaluatePublishedFormCommand = { catalogKey: unknown; publishedRevision: unknown; answers: unknown };
import type { EvaluationScoreResult, ScoreResult } from '../../domain/scoring';
export type EvaluationResult = ScoreResult;
export type RawResultDomain = { resultDisplay: 'score'; score: number; minScore: number; maxScore: number; questionCount: number; percentage?: never; band?: never };
export type EvaluatePublishedFormResult =
  | ({ publishedRevision: number } & EvaluationScoreResult)
  | { publishedRevision: number; general: (EvaluationResult | RawResultDomain) | null; dimensions: Array<(EvaluationResult | RawResultDomain) & { id: string; name: string; description: string }>; score?: number; percentage?: number; band?: EvaluationResult['band']; resultDisplay?: 'score'; minScore?: number; maxScore?: number; questionCount?: number };
