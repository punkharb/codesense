import { Hono } from 'hono';
import {
  listCuratedSummaries,
  getCuratedServer,
  toClientProblem as curatedToClient,
} from '../services/problems.js';
import {
  generateAndStore,
  getGeneratedById,
  toClientProblem as generatedToClient,
} from '../services/generated-problems.js';
import { generateProblemSchema, translateStarterSchema } from '../schemas/requests.js';
import { getAIService } from '../services/ai/index.js';
import { HttpError } from '../lib/http-error.js';
import { parseJson } from '../lib/parse.js';
import { limits } from '../middleware/rate-limit.js';
import { quota } from '../middleware/quota.js';

export const problems = new Hono();

const starterCache = new Map<string, string>();

problems.post('/translate-starter', limits.translate, async (c) => {
  const body = await parseJson(c.req.json(), translateStarterSchema);

  const cacheKey = `${body.problemSource}:${body.problemId}:${body.targetLanguage}`;
  const hit = starterCache.get(cacheKey);
  if (hit) return c.json({ code: hit });

  if (body.problemSource === 'curated') {
    const p = getCuratedServer(body.problemId);
    if (!p) throw new HttpError(404, 'problem_not_found', 'NOT_FOUND');
    const fixed = p.startersByLang?.[body.targetLanguage];
    if (fixed) {
      starterCache.set(cacheKey, fixed);
      return c.json({ code: fixed });
    }
    if (body.targetLanguage === p.language) {
      return c.json({ code: p.starterCode });
    }
    const ai = getAIService();
    const result = await ai.translateStarter({
      functionName: p.functionName,
      sourceCode: p.starterCode,
      sourceLanguage: p.language,
      targetLanguage: body.targetLanguage,
      problemTitle: p.title,
      problemDescription: p.description,
    });
    starterCache.set(cacheKey, result.code);
    return c.json({ code: result.code });
  }

  const g = await getGeneratedById(body.problemId);
  if (!g) throw new HttpError(404, 'problem_not_found', 'NOT_FOUND');
  if (body.targetLanguage === g.language) {
    return c.json({ code: g.starterCode });
  }
  const ai = getAIService();
  const result = await ai.translateStarter({
    functionName: g.functionName,
    sourceCode: g.starterCode,
    sourceLanguage: g.language,
    targetLanguage: body.targetLanguage,
    problemTitle: g.title,
    problemDescription: g.description,
  });
  starterCache.set(cacheKey, result.code);
  return c.json({ code: result.code });
});

problems.get('/curated', (c) => c.json(listCuratedSummaries()));

problems.get('/curated/:id', (c) => {
  const id = c.req.param('id');
  const p = getCuratedServer(id);
  if (!p) throw new HttpError(404, 'problem_not_found', 'NOT_FOUND');
  return c.json(curatedToClient(p));
});

problems.post('/generate', limits.generateProblem, quota('generate'), async (c) => {
  const ident = c.get('identity');
  if (!ident?.sessionId) throw new HttpError(400, 'missing_session', 'BAD_REQUEST');

  const body = await parseJson(
    c.req.json().catch(() => ({})),
    generateProblemSchema,
  );
  const stored = await generateAndStore(
    { difficulty: body.difficulty, theme: body.theme ?? null, language: body.language },
    ident.sessionId,
    ident.userId ?? null,
  );
  return c.json(generatedToClient(stored));
});

problems.get('/generated/:id', async (c) => {
  const id = c.req.param('id');
  const ident = c.get('identity');
  if (!ident?.sessionId) throw new HttpError(400, 'missing_session', 'BAD_REQUEST');
  const stored = await getGeneratedById(id);
  if (!stored) throw new HttpError(404, 'problem_not_found', 'NOT_FOUND');
  const ownsViaSession = stored.sessionId === ident.sessionId;
  const ownsViaUser = ident.userId && stored.sessionId === ident.userId;
  if (!ownsViaSession && !ownsViaUser) {
    throw new HttpError(403, 'forbidden', 'FORBIDDEN');
  }
  return c.json(generatedToClient(stored));
});
