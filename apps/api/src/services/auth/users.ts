import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, schema } from '../../db/client.js';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function emailToSlug(email: string): string {
  const local = email.split('@')[0] ?? 'user';
  const cleaned = local.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
  return cleaned.length > 0 ? cleaned : 'user';
}

export async function findUserByEmail(email: string): Promise<schema.UserRow | null> {
  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, normalizeEmail(email)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findUserById(id: string): Promise<schema.UserRow | null> {
  const rows = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function findUserBySlug(slug: string): Promise<schema.UserRow | null> {
  const rows = await db.select().from(schema.users).where(eq(schema.users.slug, slug)).limit(1);
  return rows[0] ?? null;
}

async function uniqueSlug(base: string): Promise<string> {
  let candidate = base;
  let suffix = 0;
  // bounded retry; collisions in dev are rare
  while (suffix < 25) {
    const existing = await findUserBySlug(candidate);
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix + 1}`;
  }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function findOrCreateUserByEmail(email: string): Promise<schema.UserRow> {
  const normalized = normalizeEmail(email);
  const existing = await findUserByEmail(normalized);
  if (existing) return existing;

  const slug = await uniqueSlug(emailToSlug(normalized));
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  await db.insert(schema.users).values({
    id,
    email: normalized,
    slug,
    plan: 'free',
    eloRating: 1200,
    peakElo: 1200,
    emailDigestOptIn: false,
    createdAt,
  });
  const fresh = await findUserById(id);
  if (!fresh) throw new Error('user vanished after insert');
  return fresh;
}

export async function setUserDisplayName(userId: string, name: string | null): Promise<void> {
  await db
    .update(schema.users)
    .set({ displayName: name?.slice(0, 30) ?? null })
    .where(eq(schema.users.id, userId));
}

export async function setEmailVerified(userId: string): Promise<void> {
  await db
    .update(schema.users)
    .set({ emailVerifiedAt: new Date().toISOString() })
    .where(eq(schema.users.id, userId));
}

export async function setEmailDigestOptIn(userId: string, optIn: boolean): Promise<void> {
  await db.update(schema.users).set({ emailDigestOptIn: optIn }).where(eq(schema.users.id, userId));
}
