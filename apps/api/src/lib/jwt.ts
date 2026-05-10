import { SignJWT, jwtVerify } from 'jose';
import { loadEnv } from './env.js';

export interface JwtPayload {
  sub: string; // user id
  sid: string; // auth_session id
  plan: 'free' | 'pro';
  type: 'user' | 'anon';
  iat: number;
  exp: number;
}

function secretKey(): Uint8Array {
  const env = loadEnv();
  return new TextEncoder().encode(env.JWT_SECRET);
}

const ISSUER = 'codesense';
const AUDIENCE = 'codesense-web';

export async function signSessionJwt(input: {
  userId: string;
  sessionId: string;
  plan: 'free' | 'pro';
  type?: 'user' | 'anon';
}): Promise<string> {
  const env = loadEnv();
  const ttlSeconds = env.AUTH_TTL_DAYS * 24 * 3600;
  return await new SignJWT({
    sid: input.sessionId,
    plan: input.plan,
    type: input.type ?? 'user',
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(input.userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(secretKey());
}

export async function verifySessionJwt(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string' ||
      (payload.plan !== 'free' && payload.plan !== 'pro') ||
      (payload.type !== 'user' && payload.type !== 'anon')
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      sid: payload.sid,
      plan: payload.plan,
      type: payload.type,
      iat: payload.iat ?? 0,
      exp: payload.exp ?? 0,
    };
  } catch {
    return null;
  }
}
