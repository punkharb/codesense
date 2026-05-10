import { Hono } from 'hono';
import crypto from 'node:crypto';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { HttpError } from '../lib/http-error.js';
import { parseJson } from '../lib/parse.js';
import { findUserBySlug } from '../services/auth/users.js';

export const referrals = new Hono();

const trackSchema = z.object({ inviterSlug: z.string().min(1).max(60) });

referrals.post('/track', async (c) => {
  const id = c.get('identity');
  if (!id?.userId) throw new HttpError(401, 'auth_required', 'UNAUTHORIZED');
  const body = await parseJson(c.req.json(), trackSchema);
  const inviter = await findUserBySlug(body.inviterSlug);
  if (!inviter) throw new HttpError(404, 'inviter_not_found', 'NOT_FOUND');
  if (inviter.id === id.userId) {
    return c.json({ ok: true, skipped: 'self' });
  }
  // dedupe: one row per (inviter, invited)
  const existing = await db
    .select()
    .from(schema.referrals)
    .where(eq(schema.referrals.invitedUserId, id.userId))
    .limit(1);
  if (existing.length > 0) return c.json({ ok: true, skipped: 'already_attributed' });

  await db.insert(schema.referrals).values({
    id: crypto.randomUUID(),
    inviterUserId: inviter.id,
    invitedUserId: id.userId,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  return c.json({ ok: true });
});
