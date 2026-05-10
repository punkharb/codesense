import crypto from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import { db, schema } from '../../db/client.js';
import { logger } from '../../lib/logger.js';
import { estimateCostUsd } from './pricing.js';

export interface UsageContext {
  userId?: string | null;
  sessionId?: string | null;
  requestId?: string | null;
}

const storage = new AsyncLocalStorage<UsageContext>();

export function runWithUsageContext<T>(ctx: UsageContext, fn: () => T): T {
  return storage.run(ctx, fn);
}

function activeContext(): UsageContext {
  return storage.getStore() ?? {};
}

export interface RecordUsageInput {
  action: 'generate' | 'score' | 'adjudicate' | 'translate';
  provider: string;
  model?: string | null;
  promptTokens?: number;
  completionTokens?: number;
  latencyMs: number;
  success: boolean;
}

export async function recordUsage(input: RecordUsageInput): Promise<void> {
  try {
    const cost = estimateCostUsd(
      input.model ?? null,
      input.promptTokens ?? 0,
      input.completionTokens ?? 0,
    );
    const ctx = activeContext();
    await db.insert(schema.aiUsageLog).values({
      id: crypto.randomUUID(),
      userId: ctx.userId ?? null,
      sessionId: ctx.sessionId ?? null,
      action: input.action,
      provider: input.provider,
      model: input.model ?? null,
      promptTokens: input.promptTokens ?? null,
      completionTokens: input.completionTokens ?? null,
      costUsd: cost.toFixed(6),
      latencyMs: input.latencyMs,
      success: input.success,
      requestId: ctx.requestId ?? null,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    logger.error({ err }, 'recordUsage failed');
  }
}
