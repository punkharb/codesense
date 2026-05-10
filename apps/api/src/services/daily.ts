import { eq } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { listCuratedSummaries } from './problems.js';

export function todayUtcDate(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

interface DailyEntry {
  date: string;
  problemId: string;
  problemSource: 'curated';
  language: 'typescript' | 'javascript' | 'python' | 'java';
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

function deterministicPick(date: string): {
  problemId: string;
  problemSource: 'curated';
  language: 'typescript';
} | null {
  const all = listCuratedSummaries();
  if (all.length === 0) return null;
  let h = 5381;
  for (let i = 0; i < date.length; i++) h = ((h << 5) + h + date.charCodeAt(i)) | 0;
  const idx = Math.abs(h) % all.length;
  const chosen = all[idx];
  if (!chosen) return null;
  return { problemId: chosen.id, problemSource: 'curated', language: 'typescript' };
}

export async function getDailyForDate(date: string): Promise<DailyEntry | null> {
  const rows = await db
    .select()
    .from(schema.dailyProblems)
    .where(eq(schema.dailyProblems.date, date))
    .limit(1);
  let row = rows[0];
  if (!row) {
    const pick = deterministicPick(date);
    if (!pick) return null;
    await db
      .insert(schema.dailyProblems)
      .values({
        date,
        problemId: pick.problemId,
        problemSource: pick.problemSource,
        language: pick.language,
        createdAt: new Date().toISOString(),
      })
      .onConflictDoNothing();
    const reread = await db
      .select()
      .from(schema.dailyProblems)
      .where(eq(schema.dailyProblems.date, date))
      .limit(1);
    row = reread[0];
    if (!row) return null;
  }

  const summaries = listCuratedSummaries();
  const summary = summaries.find((s) => s.id === row.problemId);
  if (!summary) return null;

  return {
    date: row.date,
    problemId: row.problemId,
    problemSource: 'curated',
    language: row.language as DailyEntry['language'],
    title: summary.title,
    difficulty: summary.difficulty,
  };
}
