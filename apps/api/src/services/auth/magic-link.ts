import crypto from 'node:crypto';
import { eq, and, isNull, gt, lt } from 'drizzle-orm';
import { db, schema } from '../../db/client.js';
import { findOrCreateUserByEmail, findUserById } from './users.js';
import { getEmailProvider } from './email-provider.js';
import { loadEnv } from '../../lib/env.js';
import { HttpError } from '../../lib/http-error.js';
import { logger } from '../../lib/logger.js';

const TOKEN_TTL_MS = 15 * 60 * 1000;

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function requestLink(email: string): Promise<{ userId: string }> {
  const env = loadEnv();
  const user = await findOrCreateUserByEmail(email);
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString();
  await db.insert(schema.magicLinkTokens).values({
    id: crypto.randomUUID(),
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt,
    createdAt: new Date().toISOString(),
  });

  const url = `${env.PUBLIC_WEB_URL}/auth/verify?token=${encodeURIComponent(token)}`;
  const provider = getEmailProvider();
  await provider.send({
    to: user.email,
    subject: 'Your CodeSense sign-in link',
    text: `Sign in to CodeSense. This link expires in 15 minutes:\n\n${url}\n\nIf you didn't ask for this, ignore this email.`,
    html: `<p>Sign in to CodeSense. This link expires in 15 minutes:</p>
<p><a href="${url}">${url}</a></p>
<p style="color:#888">If you didn't ask for this, ignore this email.</p>`,
  });
  logger.info({ userId: user.id, email: user.email }, 'magic link sent');
  return { userId: user.id };
}

export async function consumeToken(token: string): Promise<schema.UserRow> {
  const tokenHash = hashToken(token);
  const rows = await db
    .select()
    .from(schema.magicLinkTokens)
    .where(eq(schema.magicLinkTokens.tokenHash, tokenHash))
    .limit(1);
  const row = rows[0];
  if (!row) throw new HttpError(401, 'invalid_token', 'UNAUTHORIZED');
  if (row.usedAt) throw new HttpError(401, 'token_already_used', 'UNAUTHORIZED');
  if (new Date(row.expiresAt).getTime() < Date.now()) {
    throw new HttpError(401, 'token_expired', 'UNAUTHORIZED');
  }
  await db
    .update(schema.magicLinkTokens)
    .set({ usedAt: new Date().toISOString() })
    .where(eq(schema.magicLinkTokens.id, row.id));
  const user = await findUserById(row.userId);
  if (!user) throw new HttpError(401, 'user_missing', 'UNAUTHORIZED');
  return user;
}

export async function purgeExpiredTokens(): Promise<number> {
  const now = new Date().toISOString();
  const res = await db
    .delete(schema.magicLinkTokens)
    .where(and(isNull(schema.magicLinkTokens.usedAt), lt(schema.magicLinkTokens.expiresAt, now)))
    .returning();
  return res.length;
}

// helper for tests / future cron — kept intentionally simple
export { gt };
