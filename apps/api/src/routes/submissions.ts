import { Hono } from 'hono';
import { submitSchema } from '../schemas/requests.js';
import { getSubmissionForSession, scoreAndStoreSubmission } from '../services/submissions.js';
import { redactSubmissionForClient } from '../services/submissions-redact.js';
import { HttpError } from '../lib/http-error.js';
import { parseJson } from '../lib/parse.js';
import { limits } from '../middleware/rate-limit.js';
import { quota } from '../middleware/quota.js';

export const submissions = new Hono();

submissions.post('/', limits.submission, quota('submission'), async (c) => {
  const id = c.get('identity');
  if (!id?.sessionId) throw new HttpError(400, 'missing_session', 'BAD_REQUEST');

  const body = await parseJson(c.req.json(), submitSchema);
  const submission = await scoreAndStoreSubmission({
    sessionId: id.sessionId,
    userId: id.userId,
    problemId: body.problemId,
    problemSource: body.problemSource,
    code: body.code,
    language: body.language,
  });
  return c.json(redactSubmissionForClient(submission));
});

submissions.get('/:id', async (c) => {
  const subId = c.req.param('id');
  const ident = c.get('identity');
  if (!ident?.sessionId) throw new HttpError(400, 'missing_session', 'BAD_REQUEST');

  const result = await getSubmissionForSession(subId, ident.sessionId);
  if (!result) throw new HttpError(404, 'submission_not_found', 'NOT_FOUND');
  if (!result.isOwner) throw new HttpError(403, 'forbidden', 'FORBIDDEN');
  return c.json(redactSubmissionForClient(result.submission));
});
