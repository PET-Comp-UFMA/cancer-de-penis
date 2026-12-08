export type EvaluationSnapshotOption = { id: string; score: number | null };
export type EvaluationSnapshotQuestion = { id: string; options: readonly EvaluationSnapshotOption[] };
export type EvaluationSnapshotResultBand = { id: string; minScore: number | null; maxScore: number | null; risk: string; description: string; color?: string };
export type EvaluationSnapshotScope = { id: string; name: string; description: string; questions: readonly EvaluationSnapshotQuestion[]; resultBands: readonly EvaluationSnapshotResultBand[] };
export type PublishedEvaluationSnapshot = { catalogKey: string; publishedRevision: number; questions: readonly EvaluationSnapshotQuestion[]; resultBands: readonly EvaluationSnapshotResultBand[]; resultDisplay?: import('@/shared/lib/result-display').ResultDisplay; dimensions?: readonly EvaluationSnapshotScope[] };
