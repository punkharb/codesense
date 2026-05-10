import { and, desc, eq, gte } from 'drizzle-orm';
import { db, schema } from '../db/client.js';

export const STREAK_MIN_SCORE = 70;

export interface StreakInfo {
  current: number;
  best: number;
  totalSolveDays: number;
  lastSolveDate: string | null;
}

function utcDate(iso: string): string {
  return iso.slice(0, 10);
}

function diffDays(a: string, b: string): number {
  const ms = new Date(a).getTime() - new Date(b).getTime();
  return Math.round(ms / 86_400_000);
}

export async function streakForUser(userId: string): Promise<StreakInfo> {
  const rows = await db
    .select({
      qualityScore: schema.submissions.qualityScore,
      createdAt: schema.submissions.createdAt,
    })
    .from(schema.submissions)
    .where(
      and(
        eq(schema.submissions.userId, userId),
        gte(schema.submissions.qualityScore, STREAK_MIN_SCORE),
      ),
    )
    .orderBy(desc(schema.submissions.createdAt));
  return computeStreaks(rows.map((r) => utcDate(r.createdAt)));
}

export async function streakForSession(sessionId: string): Promise<StreakInfo> {
  const rows = await db
    .select({
      qualityScore: schema.submissions.qualityScore,
      createdAt: schema.submissions.createdAt,
    })
    .from(schema.submissions)
    .where(
      and(
        eq(schema.submissions.sessionId, sessionId),
        gte(schema.submissions.qualityScore, STREAK_MIN_SCORE),
      ),
    )
    .orderBy(desc(schema.submissions.createdAt));
  return computeStreaks(rows.map((r) => utcDate(r.createdAt)));
}

export function computeStreaks(datesDesc: string[]): StreakInfo {
  if (datesDesc.length === 0) {
    return { current: 0, best: 0, totalSolveDays: 0, lastSolveDate: null };
  }
  const uniqueDays = Array.from(new Set(datesDesc)); // already desc
  const today = new Date().toISOString().slice(0, 10);
  const lastSolveDate = uniqueDays[0] ?? null;

  let current = 0;
  if (lastSolveDate) {
    const gap = diffDays(today, lastSolveDate);
    if (gap <= 1) {
      current = 1;
      for (let i = 1; i < uniqueDays.length; i++) {
        const a = uniqueDays[i - 1];
        const b = uniqueDays[i];
        if (!a || !b) break;
        if (diffDays(a, b) === 1) current += 1;
        else break;
      }
    }
  }

  let best = 0;
  let run = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const a = uniqueDays[i - 1];
    const b = uniqueDays[i];
    if (!a || !b) break;
    if (diffDays(a, b) === 1) run += 1;
    else {
      if (run > best) best = run;
      run = 1;
    }
  }
  if (run > best) best = run;
  if (current > best) best = current;

  return {
    current,
    best,
    totalSolveDays: uniqueDays.length,
    lastSolveDate,
  };
}
