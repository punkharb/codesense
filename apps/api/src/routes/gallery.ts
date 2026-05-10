import { Hono } from 'hono';
import { z } from 'zod';
import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { HttpError } from '../lib/http-error.js';
import { parseJson } from '../lib/parse.js';

export const gallery = new Hono();

gallery.get('/:problemId', async (c) => {
  const problemId = c.req.param('problemId');
  const rows = await db
    .select({
      id: schema.submissions.id,
      problemTitle: schema.submissions.problemTitle,
      qualityScore: schema.submissions.qualityScore,
      language: schema.submissions.language,
      code: schema.submissions.code,
      feedback: schema.submissions.feedback,
      createdAt: schema.submissions.createdAt,
      userId: schema.submissions.userId,
    })
    .from(schema.submissions)
    .where(
      and(eq(schema.submissions.problemId, problemId), eq(schema.submissions.shareOptIn, true)),
    )
    .orderBy(desc(schema.submissions.qualityScore))
    .limit(10);

  const userIds = Array.from(new Set(rows.map((r) => r.userId).filter(Boolean) as string[]));
  const users =
    userIds.length === 0
      ? []
      : await db
          .select({
            id: schema.users.id,
            slug: schema.users.slug,
            displayName: schema.users.displayName,
          })
          .from(schema.users);
  const byId = new Map(users.map((u) => [u.id, u]));

  return c.json({
    problemId,
    entries: rows.map((r) => ({
      id: r.id,
      qualityScore: r.qualityScore,
      language: r.language,
      code: r.code,
      feedback: r.feedback,
      createdAt: r.createdAt,
      author: r.userId ? (byId.get(r.userId) ?? null) : null,
    })),
  });
});

const optInSchema = z.object({ shareOptIn: z.boolean() });

gallery.post('/submission/:id/share', async (c) => {
  const id = c.req.param('id');
  const ident = c.get('identity');
  if (!ident?.userId) throw new HttpError(401, 'auth_required', 'UNAUTHORIZED');

  const body = await parseJson(c.req.json(), optInSchema);

  const rows = await db
    .select()
    .from(schema.submissions)
    .where(eq(schema.submissions.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) throw new HttpError(404, 'submission_not_found', 'NOT_FOUND');
  if (row.userId !== ident.userId) throw new HttpError(403, 'forbidden', 'FORBIDDEN');

  await db
    .update(schema.submissions)
    .set({ shareOptIn: body.shareOptIn })
    .where(eq(schema.submissions.id, id));
  return c.json({ ok: true, shareOptIn: body.shareOptIn });
});
