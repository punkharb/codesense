import type { MiddlewareHandler } from 'hono';
import { getCookie } from 'hono/cookie';
import { verifySessionJwt } from '../lib/jwt.js';
import { loadEnv } from '../lib/env.js';
import { isSessionValid } from '../services/auth/sessions.js';

export interface Identity {
  userId: string | null;
  sessionId: string;
  plan: 'free' | 'pro';
  type: 'user' | 'anon';
}

declare module 'hono' {
  interface ContextVariableMap {
    identity: Identity;
  }
}

function pickAuthToken(c: import('hono').Context): string | null {
  const authHeader = c.req.header('authorization');
  if (authHeader?.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim() || null;
  }
  const env = loadEnv();
  const cookie = getCookie(c, env.AUTH_COOKIE_NAME);
  return cookie ?? null;
}

export const identity: MiddlewareHandler = async (c, next) => {
  const token = pickAuthToken(c);
  if (token) {
    const payload = await verifySessionJwt(token);
    if (payload && (await isSessionValid(payload.sid))) {
      c.set('identity', {
        userId: payload.sub,
        sessionId: payload.sid,
        plan: payload.plan,
        type: payload.type,
      });
      await next();
      return;
    }
  }

  const sessionHeader = c.req.header('x-session-id');
  c.set('identity', {
    userId: null,
    sessionId: sessionHeader ?? '',
    plan: 'free',
    type: 'anon',
  });
  await next();
};
