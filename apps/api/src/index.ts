import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { health } from './routes/health.js';
import { problems } from './routes/problems.js';
import { submissions } from './routes/submissions.js';
import { battles } from './routes/battles.js';
import { history } from './routes/history.js';
import { auth } from './routes/auth.js';
import { daily } from './routes/daily.js';
import { profiles } from './routes/profiles.js';
import { leaderboard } from './routes/leaderboard.js';
import { og } from './routes/og.js';
import { gallery } from './routes/gallery.js';
import { referrals } from './routes/referrals.js';
import { billing } from './routes/billing.js';
import { corsOrigins, loadEnv } from './lib/env.js';
import { logger } from './lib/logger.js';
import { requestId } from './middleware/request-id.js';
import { identity } from './middleware/identity.js';
import { usageContext } from './middleware/usage-context.js';
import { errorHandler } from './lib/error-handler.js';
import { initObservability, captureError } from './lib/observability.js';
import { runMigrations } from './db/migrate.js';

const env = loadEnv();
initObservability(env);
runMigrations();

const app = new Hono();

app.use('*', requestId);
app.use(
  '/api/*',
  cors({
    origin: corsOrigins(env),
    credentials: true,
    allowHeaders: [
      'Content-Type',
      'Authorization',
      'x-session-id',
      'x-display-name',
      'x-request-id',
    ],
    exposeHeaders: ['x-request-id'],
  }),
);
app.use('/api/*', identity);
app.use('/api/*', usageContext);

app.route('/health', health);
app.route('/api/auth', auth);
app.route('/api/problems', problems);
app.route('/api/submissions', submissions);
app.route('/api/battles', battles);
app.route('/api/history', history);
app.route('/api/daily', daily);
app.route('/api/u', profiles);
app.route('/api/leaderboard', leaderboard);
app.route('/api/og', og);
app.route('/api/gallery', gallery);
app.route('/api/referrals', referrals);
app.route('/api/billing', billing);

// Serve SPA assets in production. Image build copies apps/web/dist into
// apps/api/dist/public; mount as a static fallback after API routes.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, './public');
const indexHtmlPath = path.join(publicDir, 'index.html');
const hasSpaBuild = fs.existsSync(indexHtmlPath);
if (hasSpaBuild) {
  const root = path.relative(process.cwd(), publicDir) || '.';
  app.use('/*', serveStatic({ root }));
  logger.info({ publicDir }, 'serving SPA from disk');
}

app.onError((err, c) => {
  captureError(err, { requestId: c.get('requestId'), path: c.req.path, method: c.req.method });
  return errorHandler(err, c);
});

app.notFound((c) => {
  if (c.req.path.startsWith('/api/') || c.req.path.startsWith('/health')) {
    return c.json({ error: 'not_found', code: 'NOT_FOUND' as const }, 404);
  }
  if (hasSpaBuild) {
    const html = fs.readFileSync(indexHtmlPath, 'utf8');
    return c.html(html);
  }
  return c.json({ error: 'not_found', code: 'NOT_FOUND' as const }, 404);
});

serve({ fetch: app.fetch, port: env.PORT });
logger.info({ port: env.PORT, env: env.NODE_ENV, aiProvider: env.AI_PROVIDER }, 'api listening');
