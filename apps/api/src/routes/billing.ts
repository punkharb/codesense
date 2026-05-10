import { Hono } from 'hono';
import { z } from 'zod';
import {
  applySubscriptionState,
  ensureCustomer,
  getStripe,
  recordEventOnce,
} from '../services/billing.js';
import { findUserById } from '../services/auth/users.js';
import { HttpError } from '../lib/http-error.js';
import { parseJson } from '../lib/parse.js';
import { loadEnv } from '../lib/env.js';
import { currentUsage } from '../services/quota.js';
import { logger } from '../lib/logger.js';

export const billing = new Hono();

const checkoutSchema = z.object({ interval: z.enum(['monthly', 'yearly']).default('monthly') });

billing.post('/checkout', async (c) => {
  const env = loadEnv();
  const stripe = getStripe();
  if (!stripe) throw new HttpError(503, 'billing_disabled', 'INTERNAL');
  const id = c.get('identity');
  if (!id?.userId) throw new HttpError(401, 'auth_required', 'UNAUTHORIZED');
  const user = await findUserById(id.userId);
  if (!user) throw new HttpError(404, 'user_not_found', 'NOT_FOUND');
  const body = await parseJson(
    c.req.json().catch(() => ({})),
    checkoutSchema,
  );
  const price = body.interval === 'yearly' ? env.STRIPE_PRICE_YEARLY : env.STRIPE_PRICE_MONTHLY;
  if (!price) throw new HttpError(503, 'price_not_configured', 'INTERNAL');

  const customerId = await ensureCustomer({ userId: user.id, email: user.email });
  if (!customerId) throw new HttpError(503, 'billing_disabled', 'INTERNAL');

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price, quantity: 1 }],
    success_url: `${env.PUBLIC_WEB_URL}/settings/billing?status=success`,
    cancel_url: `${env.PUBLIC_WEB_URL}/pricing?status=cancelled`,
    subscription_data: { trial_period_days: 14, metadata: { userId: user.id } },
    metadata: { userId: user.id },
  });
  return c.json({ url: session.url });
});

billing.post('/portal', async (c) => {
  const env = loadEnv();
  const stripe = getStripe();
  if (!stripe) throw new HttpError(503, 'billing_disabled', 'INTERNAL');
  const id = c.get('identity');
  if (!id?.userId) throw new HttpError(401, 'auth_required', 'UNAUTHORIZED');
  const user = await findUserById(id.userId);
  if (!user?.stripeCustomerId) throw new HttpError(404, 'no_customer', 'NOT_FOUND');
  const session = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${env.PUBLIC_WEB_URL}/settings/billing`,
  });
  return c.json({ url: session.url });
});

billing.get('/usage', async (c) => {
  const id = c.get('identity');
  if (!id?.userId) throw new HttpError(401, 'auth_required', 'UNAUTHORIZED');
  const user = await findUserById(id.userId);
  if (!user) throw new HttpError(404, 'user_not_found', 'NOT_FOUND');
  const usage = await currentUsage(id.userId, id.sessionId, user.plan as 'free' | 'pro', 'user');
  return c.json({
    plan: user.plan,
    subscriptionStatus: user.subscriptionStatus,
    currentPeriodEnd: user.currentPeriodEnd,
    trialEndsAt: user.trialEndsAt,
    usage,
  });
});

billing.post('/webhook', async (c) => {
  const env = loadEnv();
  const stripe = getStripe();
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET)
    throw new HttpError(503, 'billing_disabled', 'INTERNAL');
  const sig = c.req.header('stripe-signature');
  if (!sig) throw new HttpError(400, 'missing_signature', 'BAD_REQUEST');

  const raw = await c.req.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    logger.warn({ err }, 'stripe webhook signature failed');
    throw new HttpError(400, 'invalid_signature', 'BAD_REQUEST');
  }

  const fresh = await recordEventOnce(event.id, event.type);
  if (!fresh) return c.json({ ok: true, deduped: true });

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const customerId = typeof session.customer === 'string' ? session.customer : null;
      const subscriptionId = typeof session.subscription === 'string' ? session.subscription : null;
      if (customerId && subscriptionId) {
        const sub = await stripe.subscriptions.retrieve(subscriptionId);
        await applySubscriptionState(customerId, {
          plan: sub.status === 'active' || sub.status === 'trialing' ? 'pro' : 'free',
          subscriptionId,
          status: sub.status,
          currentPeriodEnd:
            (sub as unknown as { current_period_end?: number }).current_period_end ?? null,
        });
      }
      break;
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.created': {
      const sub = event.data.object;
      const customerId = typeof sub.customer === 'string' ? sub.customer : null;
      if (customerId) {
        await applySubscriptionState(customerId, {
          plan: sub.status === 'active' || sub.status === 'trialing' ? 'pro' : 'free',
          subscriptionId: sub.id,
          status: sub.status,
          currentPeriodEnd:
            (sub as unknown as { current_period_end?: number }).current_period_end ?? null,
        });
      }
      break;
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object;
      const customerId = typeof sub.customer === 'string' ? sub.customer : null;
      if (customerId) {
        await applySubscriptionState(customerId, {
          plan: 'free',
          subscriptionId: null,
          status: 'canceled',
          currentPeriodEnd: null,
        });
      }
      break;
    }
    default:
      logger.debug({ type: event.type }, 'stripe webhook unhandled');
  }

  return c.json({ ok: true });
});
