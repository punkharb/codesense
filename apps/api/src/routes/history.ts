import { Hono } from 'hono';
import { listHistoryForSession } from '../services/submissions.js';
import { HttpError } from '../lib/http-error.js';

export const history = new Hono();

history.get('/', async (c) => {
  const id = c.get('identity');
  if (!id?.sessionId) throw new HttpError(400, 'missing_session', 'BAD_REQUEST');
  const items = await listHistoryForSession(id.sessionId, id.userId ?? undefined);
  return c.json(items);
});
