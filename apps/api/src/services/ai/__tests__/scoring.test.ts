import { describe, it, expect } from 'vitest';
import {
  buildRubricMatches,
  clampScore,
  computeQualityScore,
  correctnessFromResults,
  insightBonus,
  keywordMatchInsights,
  totalDimensionWeight,
  weightedAverage,
} from '../scoring.js';

const dims = {
  correctness: 50,
  complexity: 15,
  readability: 10,
  edgeCases: 15,
  idiomatic: 10,
};

const insights = [
  { id: 'sliding-window', description: 'Uses a sliding window with two pointers', weight: 30 },
  { id: 'on-time', description: 'Achieves O(n) time, not quadratic', weight: 25 },
];

const toMatch = (i: { id: string; description: string; weight: number }, matched: boolean) => ({
  insightId: i.id,
  description: i.description,
  weight: i.weight,
  matched,
});

describe('totalDimensionWeight', () => {
  it('sums all five weights', () => {
    expect(totalDimensionWeight(dims)).toBe(100);
  });
});

describe('weightedAverage', () => {
  it('returns full marks when every dimension is 100', () => {
    expect(
      weightedAverage(
        { correctness: 100, complexity: 100, readability: 100, edgeCases: 100, idiomatic: 100 },
        dims,
      ),
    ).toBe(100);
  });

  it('weights correctness most heavily', () => {
    const correctnessOnly = weightedAverage(
      { correctness: 100, complexity: 0, readability: 0, edgeCases: 0, idiomatic: 0 },
      dims,
    );
    expect(correctnessOnly).toBe(50);
  });

  it('handles empty weights without dividing by zero', () => {
    const avg = weightedAverage(
      { correctness: 80, complexity: 80, readability: 80, edgeCases: 80, idiomatic: 80 },
      { correctness: 0, complexity: 0, readability: 0, edgeCases: 0, idiomatic: 0 },
    );
    expect(Number.isFinite(avg)).toBe(true);
  });
});

describe('insightBonus', () => {
  it('returns 0 when nothing matched', () => {
    const bonus = insightBonus(insights.map((i) => toMatch(i, false)));
    expect(bonus).toBe(0);
  });

  it('returns full 10-point bonus when all insights matched', () => {
    const bonus = insightBonus(insights.map((i) => toMatch(i, true)));
    expect(bonus).toBe(10);
  });

  it('returns weighted partial bonus', () => {
    const matches = [toMatch(insights[0]!, true), toMatch(insights[1]!, false)];
    expect(insightBonus(matches)).toBeCloseTo((30 / 55) * 10, 5);
  });

  it('returns 0 when there are no insights at all', () => {
    expect(insightBonus([])).toBe(0);
  });
});

describe('clampScore', () => {
  it('floors at 0', () => {
    expect(clampScore(-12)).toBe(0);
  });
  it('caps at 100', () => {
    expect(clampScore(120)).toBe(100);
  });
  it('rounds to nearest integer', () => {
    expect(clampScore(81.49)).toBe(81);
    expect(clampScore(81.5)).toBe(82);
  });
});

describe('computeQualityScore', () => {
  it('produces 100 when all dimensions and insights are perfect', () => {
    const score = computeQualityScore({
      breakdown: {
        correctness: 100,
        complexity: 100,
        readability: 100,
        edgeCases: 100,
        idiomatic: 100,
      },
      dimensions: dims,
      rubricMatches: insights.map((i) => toMatch(i, true)),
    });
    expect(score).toBe(100);
  });

  it('caps at 100 even when bonus would push above', () => {
    const score = computeQualityScore({
      breakdown: {
        correctness: 100,
        complexity: 100,
        readability: 100,
        edgeCases: 100,
        idiomatic: 100,
      },
      dimensions: dims,
      rubricMatches: insights.map((i) => toMatch(i, true)),
    });
    expect(score).toBeLessThanOrEqual(100);
  });

  it('returns 0 when nothing works', () => {
    const score = computeQualityScore({
      breakdown: {
        correctness: 0,
        complexity: 0,
        readability: 0,
        edgeCases: 0,
        idiomatic: 0,
      },
      dimensions: dims,
      rubricMatches: insights.map((i) => toMatch(i, false)),
    });
    expect(score).toBe(0);
  });

  it('rewards correctness gains heavily', () => {
    const low = computeQualityScore({
      breakdown: {
        correctness: 50,
        complexity: 100,
        readability: 100,
        edgeCases: 100,
        idiomatic: 100,
      },
      dimensions: dims,
      rubricMatches: [],
    });
    const high = computeQualityScore({
      breakdown: {
        correctness: 100,
        complexity: 50,
        readability: 100,
        edgeCases: 100,
        idiomatic: 100,
      },
      dimensions: dims,
      rubricMatches: [],
    });
    expect(high).toBeGreaterThan(low);
  });
});

describe('correctnessFromResults', () => {
  it('returns 0 when no tests run', () => {
    expect(correctnessFromResults(0, 0)).toBe(0);
  });
  it('rounds to integer percent', () => {
    expect(correctnessFromResults(2, 3)).toBe(67);
  });
  it('returns 100 when all pass', () => {
    expect(correctnessFromResults(5, 5)).toBe(100);
  });
});

describe('buildRubricMatches', () => {
  it('preserves insight metadata and applies decisions', () => {
    const matches = buildRubricMatches(insights, [{ insightId: 'sliding-window', matched: true }]);
    expect(matches).toHaveLength(2);
    expect(matches[0]?.matched).toBe(true);
    expect(matches[0]?.weight).toBe(30);
    expect(matches[0]?.description).toContain('sliding');
    expect(matches[1]?.matched).toBe(false);
  });

  it('defaults to unmatched when AI omitted an insight', () => {
    const matches = buildRubricMatches(insights, []);
    expect(matches.every((m) => !m.matched)).toBe(true);
  });
});

describe('keywordMatchInsights', () => {
  it('matches when description keywords appear in code', () => {
    const matches = keywordMatchInsights(insights, 'function slidingWindow() { /* pointers */ }');
    const slidingMatch = matches.find((m) => m.insightId === 'sliding-window');
    expect(slidingMatch?.matched).toBe(true);
  });

  it('does not match when keywords absent', () => {
    const matches = keywordMatchInsights(insights, 'const a = 1; return a;');
    expect(matches.every((m) => !m.matched)).toBe(true);
  });
});
