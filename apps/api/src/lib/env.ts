import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).optional(),

    DATABASE_FILE: z.string().min(1).optional(),
    PROBLEMS_DIR: z.string().min(1).optional(),

    AI_PROVIDER: z.enum(['mock', 'google', 'anthropic', 'openai', 'ollama']).default('mock'),
    GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1).optional(),
    GOOGLE_MODEL_JUDGE: z.string().min(1).optional(),
    GOOGLE_MODEL_FEEDBACK: z.string().min(1).optional(),
    ANTHROPIC_API_KEY: z.string().optional(),
    OPENAI_API_KEY: z.string().optional(),
    OPENROUTER_API_KEY: z.string().optional(),
    OLLAMA_BASE_URL: z.string().optional(),

    CORS_ORIGINS: z.string().min(1).default('http://localhost:5173'),

    SENTRY_DSN: z.string().url().optional(),
    SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.1),

    RATE_LIMIT_DISABLED: z.enum(['0', '1']).optional(),

    JWT_SECRET: z.string().min(16).default('dev-only-insecure-secret-please-override-32+'),
    AUTH_COOKIE_NAME: z.string().min(1).default('cb_auth'),
    AUTH_COOKIE_SECURE: z.enum(['0', '1']).optional(),
    AUTH_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),

    EMAIL_PROVIDER: z.enum(['stub', 'resend']).default('stub'),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().email().default('codesense@example.com'),

    PUBLIC_WEB_URL: z.string().url().default('http://localhost:5173'),

    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    STRIPE_PRICE_MONTHLY: z.string().optional(),
    STRIPE_PRICE_YEARLY: z.string().optional(),

    SANDBOX_MODE: z.enum(['vm', 'isolated']).default('vm'),
  })
  .superRefine((env, ctx) => {
    if (env.AI_PROVIDER === 'google' && !env.GOOGLE_GENERATIVE_AI_API_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['GOOGLE_GENERATIVE_AI_API_KEY'],
        message: 'required when AI_PROVIDER=google',
      });
    }
    if (env.EMAIL_PROVIDER === 'resend' && !env.RESEND_API_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['RESEND_API_KEY'],
        message: 'required when EMAIL_PROVIDER=resend',
      });
    }
    if (env.NODE_ENV === 'production' && env.JWT_SECRET.startsWith('dev-only-')) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'must be overridden in production',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function loadEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.') || '(env)'}: ${i.message}`)
      .join('\n');
    console.error(`[env] invalid configuration:\n${issues}`);
    process.exit(1);
  }
  cached = parsed.data;
  return cached;
}

export function corsOrigins(env: Env): string[] {
  return env.CORS_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
