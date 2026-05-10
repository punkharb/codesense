import { Hono } from 'hono';
import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { findUserBySlug, findUserById } from '../services/auth/users.js';
import { streakForUser } from '../services/streaks.js';
import { listEarned } from '../services/achievements.js';
import { HttpError } from '../lib/http-error.js';

export const profiles = new Hono();

profiles.get('/:slug', async (c) => {
  const slug = c.req.param('slug');
  const id = c.get('identity');
  const isMe = slug === 'me';
  const user = isMe
    ? id?.userId
      ? await findUserById(id.userId)
      : null
    : await findUserBySlug(slug);
  if (!user) throw new HttpError(404, 'user_not_found', 'NOT_FOUND');

  const [streak, earned, recent, totalsRow] = await Promise.all([
    streakForUser(user.id),
    listEarned(user.id),
    db
      .select({
        id: schema.submissions.id,
        problemId: schema.submissions.problemId,
        problemSource: schema.submissions.problemSource,
        problemTitle: schema.submissions.problemTitle,
        qualityScore: schema.submissions.qualityScore,
        language: schema.submissions.language,
        createdAt: schema.submissions.createdAt,
        shareOptIn: schema.submissions.shareOptIn,
      })
      .from(schema.submissions)
      .where(eq(schema.submissions.userId, user.id))
      .orderBy(desc(schema.submissions.createdAt))
      .limit(10),
    db
      .select({
        qualityScore: schema.submissions.qualityScore,
      })
      .from(schema.submissions)
      .where(and(eq(schema.submissions.userId, user.id))),
  ]);

  const total = totalsRow.length;
  const avgScore =
    total === 0 ? 0 : Math.round(totalsRow.reduce((s, r) => s + r.qualityScore, 0) / total);

  return c.json({
    user: {
      slug: user.slug,
      displayName: user.displayName ?? user.slug,
      plan: user.plan,
      eloRating: user.eloRating,
      peakElo: user.peakElo,
      createdAt: user.createdAt,
    },
    stats: {
      totalSubmissions: total,
      avgScore,
      streak,
    },
    achievements: earned.map((a) => ({ code: a.code, earnedAt: a.earnedAt })),
    recent: recent.map((r) => ({
      id: r.id,
      problemId: r.problemId,
      problemSource: r.problemSource,
      problemTitle: r.problemTitle,
      qualityScore: r.qualityScore,
      language: r.language,
      createdAt: r.createdAt,
      shared: r.shareOptIn,
    })),
  });
});
