import { and, eq, gte, sql } from 'drizzle-orm';
import { db, schema } from '../db/client.js';

export const FREE_LIMITS = {
  generate: 30, // problem generations per month
  submission: 100, // total submissions per month
  battleCreate: 10, // new battles created per month
} as const;

export const ANON_LIMITS = {
  generate: 5,
  submission: 20,
  battleCreate: 3,
} as const;

export type QuotaAction = keyof typeof FREE_LIMITS;

function monthStartUtc(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

interface UsageProbe {
  used: number;
  limit: number;
  resetAt: string;
}

const cache = new Map<string, { value: UsageProbe; expiresAt: number }>();
const CACHE_TTL_MS = 60_000;

function cacheKey(action: QuotaAction, userId: string | null, sessionId: string): string {
  return `${action}:${userId ?? 'anon'}:${sessionId}`;
}

function readCache(key: string): UsageProbe | null {
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;
  if (hit) cache.delete(key);
  return null;
}

function writeCache(key: string, value: UsageProbe): void {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function nextMonthIso(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
}

async function countUsage(
  action: QuotaAction,
  userId: string | null,
  sessionId: string,
  monthStart: string,
): Promise<number> {
  const userClause = userId ? eq(schema.aiUsageLog.userId, userId) : sql`1=0`;
  const sessionClause = eq(schema.aiUsageLog.sessionId, sessionId);
  const filter = userId ? userClause : sessionClause;

  const aiAction =
    action === 'battleCreate' ? 'generate' : action === 'submission' ? 'score' : 'generate';

  const rows = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(schema.aiUsageLog)
    .where(
      and(
        filter,
        eq(schema.aiUsageLog.action, aiAction),
        gte(schema.aiUsageLog.createdAt, monthStart),
      ),
    );
  return Number(rows[0]?.count ?? 0);
}

export async function probe(
  action: QuotaAction,
  userId: string | null,
  sessionId: string,
  plan: 'free' | 'pro',
  type: 'user' | 'anon',
): Promise<UsageProbe> {
  if (plan === 'pro') {
    return { used: 0, limit: Number.POSITIVE_INFINITY, resetAt: nextMonthIso() };
  }
  const key = cacheKey(action, userId, sessionId);
  const hit = readCache(key);
  if (hit) return hit;

  const monthStart = monthStartUtc();
  const used = await countUsage(action, userId, sessionId, monthStart);
  const limits = type === 'anon' ? ANON_LIMITS : FREE_LIMITS;
  const limit = limits[action];
  const probe: UsageProbe = { used, limit, resetAt: nextMonthIso() };
  writeCache(key, probe);
  return probe;
}

export async function currentUsage(
  userId: string | null,
  sessionId: string,
  plan: 'free' | 'pro',
  type: 'user' | 'anon',
) {
  const [generate, submission, battleCreate] = await Promise.all([
    probe('generate', userId, sessionId, plan, type),
    probe('submission', userId, sessionId, plan, type),
    probe('battleCreate', userId, sessionId, plan, type),
  ]);
  return { generate, submission, battleCreate, plan };
}
