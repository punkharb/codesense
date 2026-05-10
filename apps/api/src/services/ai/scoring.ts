import type {
  ProblemRubric,
  QualityBreakdown,
  RubricInsight,
  RubricMatch,
} from '@codesense/shared';

export interface QualityScoreInput {
  breakdown: QualityBreakdown;
  dimensions: ProblemRubric['dimensions'];
  rubricMatches: RubricMatch[];
}

export const WEIGHTED_FRACTION = 0.9;
export const MAX_INSIGHT_BONUS = 10;

export function totalDimensionWeight(dims: ProblemRubric['dimensions']): number {
  return dims.correctness + dims.complexity + dims.readability + dims.edgeCases + dims.idiomatic;
}

export function weightedAverage(
  breakdown: QualityBreakdown,
  dims: ProblemRubric['dimensions'],
): number {
  const total = Math.max(1, totalDimensionWeight(dims));
  return (
    (breakdown.correctness * dims.correctness +
      breakdown.complexity * dims.complexity +
      breakdown.readability * dims.readability +
      breakdown.edgeCases * dims.edgeCases +
      breakdown.idiomatic * dims.idiomatic) /
    total
  );
}

export function insightBonus(matches: RubricMatch[]): number {
  const total = matches.reduce((s, m) => s + m.weight, 0);
  if (total === 0) return 0;
  const hit = matches.filter((m) => m.matched).reduce((s, m) => s + m.weight, 0);
  return (hit / total) * MAX_INSIGHT_BONUS;
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function computeQualityScore(input: QualityScoreInput): number {
  const weighted = weightedAverage(input.breakdown, input.dimensions);
  const bonus = insightBonus(input.rubricMatches);
  return clampScore(weighted * WEIGHTED_FRACTION + bonus);
}

export function correctnessFromResults(passed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((passed / Math.max(1, total)) * 100);
}

export function buildRubricMatches(
  insights: RubricInsight[],
  decisions: Array<{ insightId: string; matched: boolean }>,
): RubricMatch[] {
  return insights.map((insight) => {
    const decision = decisions.find((d) => d.insightId === insight.id);
    return {
      insightId: insight.id,
      description: insight.description,
      matched: decision?.matched ?? false,
      weight: insight.weight,
    };
  });
}

export function extractKeywords(description: string): string[] {
  return description
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);
}

export function keywordMatchInsights(insights: RubricInsight[], code: string): RubricMatch[] {
  const lower = code.toLowerCase();
  return insights.map((insight) => {
    const keywords = extractKeywords(insight.description);
    const matched = keywords.length > 0 && keywords.some((k) => lower.includes(k));
    return {
      insightId: insight.id,
      description: insight.description,
      matched,
      weight: insight.weight,
    };
  });
}
