import { Hono } from 'hono';
import { battleSubmitSchema, createBattleSchema } from '../schemas/requests.js';
import {
  createBattle,
  getBattleById,
  getBattleProblem,
  joinBattle,
  submitToBattle,
} from '../services/battles.js';
import { getSubmissionForSession } from '../services/submissions.js';
import { redactSubmissionForClient } from '../services/submissions-redact.js';
import { HttpError } from '../lib/http-error.js';
import { parseJson } from '../lib/parse.js';
import { limits } from '../middleware/rate-limit.js';
import { quota } from '../middleware/quota.js';

export const battles = new Hono();

battles.post('/', limits.battleCreate, quota('battleCreate'), async (c) => {
  const ident = c.get('identity');
  if (!ident?.sessionId) throw new HttpError(400, 'missing_session', 'BAD_REQUEST');
  const displayName = (c.req.header('x-display-name') || '').trim().slice(0, 30) || null;

  const body = await parseJson(
    c.req.json().catch(() => ({})),
    createBattleSchema,
  );
  const result = await createBattle({
    hostSessionId: ident.sessionId,
    hostUserId: ident.userId,
    hostDisplayName: displayName,
    difficulty: body.difficulty,
    theme: body.theme ?? null,
    language: body.language,
    perPlayerBudgetMs: body.perPlayerBudgetMs,
  });
  return c.json(result);
});

battles.post('/:id/join', async (c) => {
  const ident = c.get('identity');
  if (!ident?.sessionId) throw new HttpError(400, 'missing_session', 'BAD_REQUEST');
  const displayName = (c.req.header('x-display-name') || '').trim().slice(0, 30) || null;
  const battle = await joinBattle(c.req.param('id'), ident.sessionId, ident.userId, displayName);
  return c.json(battle);
});

battles.post('/:id/submit', limits.battleSubmit, async (c) => {
  const ident = c.get('identity');
  if (!ident?.sessionId) throw new HttpError(400, 'missing_session', 'BAD_REQUEST');

  const body = await parseJson(c.req.json(), battleSubmitSchema);
  const battle = await submitToBattle(
    c.req.param('id'),
    ident.sessionId,
    ident.userId,
    body.code,
    body.language,
  );
  return c.json(battle);
});

battles.get('/:id', async (c) => {
  const ident = c.get('identity');
  if (!ident?.sessionId) throw new HttpError(400, 'missing_session', 'BAD_REQUEST');

  const battle = await getBattleById(c.req.param('id'));
  if (!battle) throw new HttpError(404, 'battle_not_found', 'NOT_FOUND');

  const sessionId = ident.sessionId;
  const isHost = battle.host.sessionId === sessionId;
  const isOpponent = battle.opponent?.sessionId === sessionId;
  const problem = await getBattleProblem(c.req.param('id'));

  let hostSubmission = null;
  let opponentSubmission = null;
  if (battle.status === 'complete') {
    if (battle.host.submissionId) {
      const r = await getSubmissionForSession(battle.host.submissionId, battle.host.sessionId);
      hostSubmission = r?.submission ?? null;
    }
    if (battle.opponent?.submissionId) {
      const r = await getSubmissionForSession(
        battle.opponent.submissionId,
        battle.opponent.sessionId,
      );
      opponentSubmission = r?.submission ?? null;
    }
  } else {
    if (isHost && battle.host.submissionId) {
      const r = await getSubmissionForSession(battle.host.submissionId, sessionId);
      hostSubmission = r?.submission ?? null;
    }
    if (isOpponent && battle.opponent?.submissionId) {
      const r = await getSubmissionForSession(battle.opponent.submissionId, sessionId);
      opponentSubmission = r?.submission ?? null;
    }
  }

  let winner: 'host' | 'opponent' | 'draw' | null = null;
  if (battle.status === 'complete') {
    if (battle.winnerSessionId === battle.host.sessionId) winner = 'host';
    else if (battle.winnerSessionId === battle.opponent?.sessionId) winner = 'opponent';
    else winner = 'draw';
  }

  return c.json({
    battle,
    problem,
    hostSubmission: hostSubmission ? redactSubmissionForClient(hostSubmission) : null,
    opponentSubmission: opponentSubmission ? redactSubmissionForClient(opponentSubmission) : null,
    isHost,
    winner,
  });
});
