import type { AIService } from './types.js';
import { MockProvider } from './providers/mock.js';
import { GoogleProvider } from './providers/google.js';
import { logger } from '../../lib/logger.js';
import { recordUsage } from './usage-log.js';

export type ProviderName = 'mock' | 'google' | 'anthropic' | 'openai' | 'ollama';

let cached: AIService | null = null;
let activeProviderName: ProviderName = 'mock';

const ACTION_MAP: Record<keyof AIService, 'generate' | 'score' | 'adjudicate' | 'translate'> = {
  generateProblem: 'generate',
  scoreCode: 'score',
  adjudicateBattle: 'adjudicate',
  translateStarter: 'translate',
};

function modelForAction(action: 'generate' | 'score' | 'adjudicate' | 'translate'): string | null {
  if (activeProviderName !== 'google') return null;
  if (action === 'adjudicate') return process.env.GOOGLE_MODEL_FEEDBACK ?? 'gemini-2.5-flash';
  return process.env.GOOGLE_MODEL_JUDGE ?? 'gemini-2.0-flash';
}

function instrument(service: AIService): AIService {
  return new Proxy(service, {
    get(target, prop, receiver) {
      const orig = Reflect.get(target, prop, receiver);
      if (typeof orig !== 'function') return orig;
      const action = ACTION_MAP[prop as keyof AIService];
      if (!action) return orig.bind(target);
      return async (...args: unknown[]) => {
        const start = Date.now();
        let success = true;
        try {
          return await (orig as (...a: unknown[]) => Promise<unknown>).apply(target, args);
        } catch (err) {
          success = false;
          throw err;
        } finally {
          const latencyMs = Date.now() - start;
          // We don't yet have token usage from the SDK call site; record best-effort.
          void recordUsage({
            action,
            provider: activeProviderName,
            model: modelForAction(action),
            latencyMs,
            success,
          });
        }
      };
    },
  });
}

export function getAIService(): AIService {
  if (cached) return cached;
  const name = (process.env.AI_PROVIDER ?? 'mock') as ProviderName;
  activeProviderName = name;
  cached = instrument(createProvider(name));
  logger.info({ provider: name }, '[ai] provider selected');
  return cached;
}

function createProvider(name: ProviderName): AIService {
  switch (name) {
    case 'mock':
      return new MockProvider();
    case 'google':
      return new GoogleProvider();
    case 'anthropic':
    case 'openai':
    case 'ollama':
      logger.warn({ provider: name }, '[ai] provider not implemented yet — falling back to mock');
      return new MockProvider();
    default:
      logger.warn({ provider: name }, '[ai] unknown provider — falling back to mock');
      return new MockProvider();
  }
}

export type {
  AIService,
  GenerateSeed,
  GeneratedProblemBody,
  ScoreCodeInput,
  AdjudicateInput,
  AdjudicateResult,
} from './types.js';
