import { Hono } from 'hono';
import { setCookie, deleteCookie } from 'hono/cookie';
import { z } from 'zod';
import { parseJson } from '../lib/parse.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { consumeToken, requestLink } from '../services/auth/magic-link.js';
import { claimAnonymousSession, createSession, revokeSession } from '../services/auth/sessions.js';
import { findUserById, setEmailVerified, setUserDisplayName } from '../services/auth/users.js';
import { loadEnv } from '../lib/env.js';

export const auth = new Hono();

const requestLinkSchema = z.object({
  email: z.string().email(),
});

const verifySchema = z.object({
  token: z.string().min(20),
  anonymousSessionId: z.string().min(1).optional(),
  displayName: z.string().min(1).max(30).optional(),
});

const requestLinkLimit = rateLimit({
  key: 'auth:request',
  capacity: 5,
  refillPerSec: 5 / 3600,
});

auth.post('/request-link', requestLinkLimit, async (c) => {
  const body = await parseJson(c.req.json(), requestLinkSchema);
  await requestLink(body.email);
  return c.json({ ok: true });
});

auth.post('/verify', async (c) => {
  const body = await parseJson(c.req.json(), verifySchema);
  const env = loadEnv();
  const user = await consumeToken(body.token);
  if (!user.emailVerifiedAt) {
    await setEmailVerified(user.id);
  }
  if (body.displayName && !user.displayName) {
    await setUserDisplayName(user.id, body.displayName);
  }
  const userAgent = c.req.header('user-agent') ?? null;
  const ipHash = hashIp(c.req.header('x-forwarded-for') ?? c.req.header('cf-connecting-ip'));
  const { sessionId, token, expiresAt } = await createSession({
    userId: user.id,
    userAgent,
    ipHash,
  });

  let claimed = { submissions: 0, battles: 0, generatedProblems: 0 };
  if (body.anonymousSessionId) {
    claimed = await claimAnonymousSession({
      userId: user.id,
      anonymousSessionId: body.anonymousSessionId,
    });
  }

  setCookie(c, env.AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.AUTH_COOKIE_SECURE === '1',
    sameSite: 'Lax',
    path: '/',
    expires: new Date(expiresAt),
  });

  const fresh = await findUserById(user.id);
  return c.json({
    token,
    user: serializeUser(fresh ?? user),
    claimed,
    sessionId,
  });
});

auth.post('/sign-out', async (c) => {
  const id = c.get('identity');
  if (id?.userId && id.sessionId) {
    await revokeSession(id.sessionId);
  }
  const env = loadEnv();
  deleteCookie(c, env.AUTH_COOKIE_NAME, { path: '/' });
  return c.json({ ok: true });
});

auth.get('/me', async (c) => {
  const id = c.get('identity');
  if (!id?.userId) return c.json({ user: null, usage: null });
  const user = await findUserById(id.userId);
  if (!user) return c.json({ user: null, usage: null });
  const { currentUsage } = await import('../services/quota.js');
  const usage = await currentUsage(id.userId, id.sessionId, user.plan as 'free' | 'pro', 'user');
  return c.json({ user: serializeUser(user), usage });
});

function serializeUser(user: import('../db/schema.js').UserRow) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    slug: user.slug,
    plan: user.plan,
    eloRating: user.eloRating,
    peakElo: user.peakElo,
    emailDigestOptIn: user.emailDigestOptIn,
    emailVerifiedAt: user.emailVerifiedAt,
    createdAt: user.createdAt,
  };
}

function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  // Simple non-crypto hash via FNV-like; we just don't want to log raw IPs.
  let h = 0xcbf29ce484222325n;
  for (const c of ip) {
    h ^= BigInt(c.charCodeAt(0));
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return h.toString(16);
}
