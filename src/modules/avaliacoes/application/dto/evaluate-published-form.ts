export type EvaluatePublishedFormCommand = { catalogKey: unknown; publishedRevision: unknown; answers: unknown };
import type { ScoreResult } from '../../domain/scoring';
export type EvaluationResult = ScoreResult;
export type EvaluatePublishedFormResult =
  | { publishedRevision: number; score: number; percentage: number; band: EvaluationResult['band'] }
  | { publishedRevision: number; general: EvaluationResult | null; dimensions: Array<EvaluationResult & { id: string; name: string; description: string }>; score?: number; percentage?: number; band?: EvaluationResult['band'] };
