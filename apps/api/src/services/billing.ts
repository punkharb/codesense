import Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db/client.js';
import { loadEnv } from '../lib/env.js';
import { logger } from '../lib/logger.js';

let cached: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (cached) return cached;
  const env = loadEnv();
  if (!env.STRIPE_SECRET_KEY) {
    logger.warn('[billing] STRIPE_SECRET_KEY missing — billing disabled');
    return null;
  }
  cached = new Stripe(env.STRIPE_SECRET_KEY);
  return cached;
}

export async function ensureCustomer(input: {
  userId: string;
  email: string;
}): Promise<string | null> {
  const stripe = getStripe();
  if (!stripe) return null;
  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, input.userId))
    .limit(1);
  const user = rows[0];
  if (!user) return null;
  if (user.stripeCustomerId) return user.stripeCustomerId;
  const customer = await stripe.customers.create({
    email: input.email,
    metadata: { userId: input.userId },
  });
  await db
    .update(schema.users)
    .set({ stripeCustomerId: customer.id })
    .where(eq(schema.users.id, input.userId));
  return customer.id;
}

export async function applySubscriptionState(
  customerId: string,
  state: {
    plan: 'free' | 'pro';
    subscriptionId: string | null;
    status: string | null;
    currentPeriodEnd: number | null;
  },
): Promise<void> {
  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.stripeCustomerId, customerId))
    .limit(1);
  const user = rows[0];
  if (!user) return;
  await db
    .update(schema.users)
    .set({
      plan: state.plan,
      stripeSubscriptionId: state.subscriptionId,
      subscriptionStatus: state.status,
      currentPeriodEnd: state.currentPeriodEnd
        ? new Date(state.currentPeriodEnd * 1000).toISOString()
        : null,
    })
    .where(eq(schema.users.id, user.id));
}

export async function recordEventOnce(eventId: string, type: string): Promise<boolean> {
  try {
    await db.insert(schema.stripeEvents).values({
      id: eventId,
      type,
      receivedAt: new Date().toISOString(),
    });
    return true;
  } catch {
    return false;
  }
}
