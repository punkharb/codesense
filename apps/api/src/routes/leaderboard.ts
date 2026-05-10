import { Hono } from 'hono';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';

export const leaderboard = new Hono();

const WINDOW_DAYS: Record<string, number> = {
  '7d': 7,
  '30d': 30,
  all: 36500,
};

leaderboard.get('/', async (c) => {
  const lang = c.req.query('lang');
  const windowParam = c.req.query('window') ?? '30d';
  const days = WINDOW_DAYS[windowParam] ?? 30;
  const since = new Date(Date.now() - days * 86_400_000).toISOString();

  const rows = await db
    .select({
      userId: schema.submissions.userId,
      totalQuality: sql<number>`SUM(${schema.submissions.qualityScore})`.as('total_quality'),
      submissions: sql<number>`COUNT(*)`.as('subs'),
      avgScore: sql<number>`AVG(${schema.submissions.qualityScore})`.as('avg_score'),
    })
    .from(schema.submissions)
    .where(
      and(
        gte(schema.submissions.createdAt, since),
        sql`${schema.submissions.userId} IS NOT NULL`,
        lang ? eq(schema.submissions.language, lang) : sql`1=1`,
      ),
    )
    .groupBy(schema.submissions.userId)
    .orderBy(desc(sql`total_quality`))
    .limit(50);

  const userIds = rows.map((r) => r.userId).filter((id): id is string => Boolean(id));
  const users =
    userIds.length === 0
      ? []
      : await db
          .select({
            id: schema.users.id,
            slug: schema.users.slug,
            displayName: schema.users.displayName,
            plan: schema.users.plan,
            eloRating: schema.users.eloRating,
          })
          .from(schema.users)
          .where(
            sql`${schema.users.id} IN (${sql.join(
              userIds.map((id) => sql`${id}`),
              sql`, `,
            )})`,
          );

  const byId = new Map(users.map((u) => [u.id, u]));

  return c.json({
    window: windowParam,
    language: lang ?? null,
    entries: rows.flatMap((r, idx) => {
      const u = r.userId ? byId.get(r.userId) : null;
      if (!u) return [];
      return [
        {
          rank: idx + 1,
          userId: u.id,
          slug: u.slug,
          displayName: u.displayName ?? u.slug,
          plan: u.plan,
          eloRating: u.eloRating,
          totalQuality: Math.round(r.totalQuality),
          submissions: Number(r.submissions),
          avgScore: Math.round(r.avgScore),
        },
      ];
    }),
  });
});

leaderboard.get('/elo', async (c) => {
  const rows = await db
    .select({
      id: schema.users.id,
      slug: schema.users.slug,
      displayName: schema.users.displayName,
      plan: schema.users.plan,
      eloRating: schema.users.eloRating,
      peakElo: schema.users.peakElo,
    })
    .from(schema.users)
    .orderBy(desc(schema.users.eloRating))
    .limit(50);
  return c.json({
    entries: rows.map((r, idx) => ({
      rank: idx + 1,
      userId: r.id,
      slug: r.slug,
      displayName: r.displayName ?? r.slug,
      plan: r.plan,
      eloRating: r.eloRating,
      peakElo: r.peakElo,
    })),
  });
});
