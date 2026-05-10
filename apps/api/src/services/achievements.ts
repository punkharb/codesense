import { and, eq, gte } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { listCuratedSummaries } from './problems.js';
import { streakForUser, STREAK_MIN_SCORE } from './streaks.js';

export type AchievementCode =
  | 'first_solve'
  | 'streak_7'
  | 'streak_30'
  | 'all_easy'
  | 'all_medium'
  | 'polyglot_3';

export interface AchievementDescriptor {
  code: AchievementCode;
  title: string;
  description: string;
}

export const ALL_ACHIEVEMENTS: AchievementDescriptor[] = [
  { code: 'first_solve', title: 'First solve', description: 'Pass any problem with score ≥ 70' },
  {
    code: 'streak_7',
    title: 'Week streak',
    description: '7 consecutive days with a passing solve',
  },
  {
    code: 'streak_30',
    title: 'Month streak',
    description: '30 consecutive days with a passing solve',
  },
  { code: 'all_easy', title: 'Easy sweep', description: 'Pass every curated easy problem' },
  { code: 'all_medium', title: 'Medium sweep', description: 'Pass every curated medium problem' },
  { code: 'polyglot_3', title: 'Polyglot', description: 'Pass problems in 3 different languages' },
];

export async function listEarned(userId: string): Promise<schema.AchievementRow[]> {
  return db.select().from(schema.achievements).where(eq(schema.achievements.userId, userId));
}

async function grant(userId: string, code: AchievementCode): Promise<boolean> {
  try {
    await db
      .insert(schema.achievements)
      .values({ userId, code, earnedAt: new Date().toISOString() })
      .onConflictDoNothing();
    return true;
  } catch {
    return false;
  }
}

interface PassingRow {
  qualityScore: number;
  language: string;
  problemId: string;
  problemSource: string;
}

async function passingSubmissions(userId: string): Promise<PassingRow[]> {
  return db
    .select({
      qualityScore: schema.submissions.qualityScore,
      language: schema.submissions.language,
      problemId: schema.submissions.problemId,
      problemSource: schema.submissions.problemSource,
    })
    .from(schema.submissions)
    .where(
      and(
        eq(schema.submissions.userId, userId),
        gte(schema.submissions.qualityScore, STREAK_MIN_SCORE),
      ),
    );
}

export async function evaluateAchievements(userId: string): Promise<AchievementCode[]> {
  const earnedRows = await listEarned(userId);
  const earned = new Set(earnedRows.map((r) => r.code));
  const newlyEarned: AchievementCode[] = [];

  const passing = await passingSubmissions(userId);
  if (passing.length === 0) return [];

  if (!earned.has('first_solve') && (await grant(userId, 'first_solve'))) {
    newlyEarned.push('first_solve');
  }

  const langs = new Set(passing.map((p) => p.language));
  if (!earned.has('polyglot_3') && langs.size >= 3 && (await grant(userId, 'polyglot_3'))) {
    newlyEarned.push('polyglot_3');
  }

  const curatedPassed = new Set(
    passing.filter((p) => p.problemSource === 'curated').map((p) => p.problemId),
  );
  const curated = listCuratedSummaries();
  const easy = curated.filter((c) => c.difficulty === 'easy');
  const medium = curated.filter((c) => c.difficulty === 'medium');
  if (
    !earned.has('all_easy') &&
    easy.length > 0 &&
    easy.every((c) => curatedPassed.has(c.id)) &&
    (await grant(userId, 'all_easy'))
  ) {
    newlyEarned.push('all_easy');
  }
  if (
    !earned.has('all_medium') &&
    medium.length > 0 &&
    medium.every((c) => curatedPassed.has(c.id)) &&
    (await grant(userId, 'all_medium'))
  ) {
    newlyEarned.push('all_medium');
  }

  const streak = await streakForUser(userId);
  if (!earned.has('streak_7') && streak.current >= 7 && (await grant(userId, 'streak_7'))) {
    newlyEarned.push('streak_7');
  }
  if (!earned.has('streak_30') && streak.current >= 30 && (await grant(userId, 'streak_30'))) {
    newlyEarned.push('streak_30');
  }

  return newlyEarned;
}
