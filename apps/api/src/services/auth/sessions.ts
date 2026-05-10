import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, schema } from '../../db/client.js';
import { signSessionJwt } from '../../lib/jwt.js';
import { loadEnv } from '../../lib/env.js';

export async function createSession(input: {
  userId: string;
  userAgent?: string | null;
  ipHash?: string | null;
}): Promise<{ sessionId: string; token: string; expiresAt: string }> {
  const env = loadEnv();
  const id = crypto.randomUUID();
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + env.AUTH_TTL_DAYS * 24 * 3600 * 1000);
  await db.insert(schema.authSessions).values({
    id,
    userId: input.userId,
    userAgent: input.userAgent ?? null,
    ipHash: input.ipHash ?? null,
    createdAt: createdAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  });
  const user = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, input.userId))
    .limit(1);
  const plan = (user[0]?.plan === 'pro' ? 'pro' : 'free') as 'free' | 'pro';
  const token = await signSessionJwt({
    userId: input.userId,
    sessionId: id,
    plan,
    type: 'user',
  });
  return { sessionId: id, token, expiresAt: expiresAt.toISOString() };
}

export async function revokeSession(sessionId: string): Promise<void> {
  await db
    .update(schema.authSessions)
    .set({ revokedAt: new Date().toISOString() })
    .where(eq(schema.authSessions.id, sessionId));
}

export async function isSessionValid(sessionId: string): Promise<boolean> {
  const rows = await db
    .select()
    .from(schema.authSessions)
    .where(eq(schema.authSessions.id, sessionId))
    .limit(1);
  const row = rows[0];
  if (!row) return false;
  if (row.revokedAt) return false;
  return new Date(row.expiresAt).getTime() > Date.now();
}

export async function claimAnonymousSession(input: {
  userId: string;
  anonymousSessionId: string;
}): Promise<{ submissions: number; battles: number; generatedProblems: number }> {
  const submissions = await db
    .update(schema.submissions)
    .set({ userId: input.userId })
    .where(eq(schema.submissions.sessionId, input.anonymousSessionId))
    .returning();
  const generatedProblems = await db
    .update(schema.generatedProblems)
    .set({ userId: input.userId })
    .where(eq(schema.generatedProblems.sessionId, input.anonymousSessionId))
    .returning();
  const hostBattles = await db
    .update(schema.battles)
    .set({ hostUserId: input.userId })
    .where(eq(schema.battles.hostSessionId, input.anonymousSessionId))
    .returning();
  const opponentBattles = await db
    .update(schema.battles)
    .set({ opponentUserId: input.userId })
    .where(eq(schema.battles.opponentSessionId, input.anonymousSessionId))
    .returning();
  return {
    submissions: submissions.length,
    battles: hostBattles.length + opponentBattles.length,
    generatedProblems: generatedProblems.length,
  };
}
