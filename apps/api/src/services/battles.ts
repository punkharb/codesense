import { eq } from 'drizzle-orm';
import type {
  Battle,
  BattleParticipant,
  BattleStatus,
  ClientProblem,
  Difficulty,
  Language,
  ProblemSource,
} from '@codesense/shared';
import { db, schema } from '../db/client.js';
import { getAIService } from './ai/index.js';
import { generateAndStore, toClientProblem as generatedToClient } from './generated-problems.js';
import { getGeneratedById } from './generated-problems.js';
import { rowToSubmission, scoreAndStoreSubmission } from './submissions.js';
import { HttpError } from './submissions.js';
import { resolveWithAdjudicator } from './battle-resolver.js';
import { applyBattleElo, type EloOutcome } from './elo.js';

const DEFAULT_BUDGET_MS = 30 * 60_000;

// In-memory mutex for resolveBattle. CLAUDE.md guarantees single-process server in Phase 0.
// If we ever move to multi-process, swap this for a row-level claim or distributed lock.
const resolving = new Map<string, Promise<void>>();

export interface CreateBattleInput {
  hostSessionId: string;
  hostUserId?: string | null;
  hostDisplayName: string | null;
  difficulty: Difficulty;
  theme?: string | null;
  language?: Language;
  perPlayerBudgetMs?: number;
}

export async function createBattle(
  input: CreateBattleInput,
): Promise<{ battle: Battle; problem: ClientProblem }> {
  const problem = await generateAndStore(
    {
      difficulty: input.difficulty,
      theme: input.theme ?? null,
      language: input.language ?? 'typescript',
    },
    input.hostSessionId,
    input.hostUserId ?? null,
  );

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const budget = input.perPlayerBudgetMs ?? DEFAULT_BUDGET_MS;

  await db.insert(schema.battles).values({
    id,
    status: 'open',
    problemId: problem.id,
    problemSource: 'generated',
    language: problem.language,
    difficulty: input.difficulty,
    perPlayerBudgetMs: budget,
    hostSessionId: input.hostSessionId,
    hostUserId: input.hostUserId ?? null,
    hostDisplayName: input.hostDisplayName,
    hostJoinedAt: createdAt,
    hostStartedAt: createdAt,
    createdAt,
  });

  const battle = await getBattleById(id);
  if (!battle) throw new Error('battle vanished after insert');
  return { battle, problem: generatedToClient(problem) };
}

export async function joinBattle(
  battleId: string,
  sessionId: string,
  userId: string | null,
  displayName: string | null,
): Promise<Battle> {
  const row = await rowById(battleId);
  if (!row) throw new HttpError(404, 'battle_not_found');
  if (row.hostSessionId === sessionId) {
    return rowToBattle(row);
  }
  if (row.opponentSessionId && row.opponentSessionId !== sessionId) {
    throw new HttpError(403, 'battle_full');
  }
  if (row.opponentSessionId === sessionId) {
    return rowToBattle(row);
  }

  const now = new Date().toISOString();
  await db
    .update(schema.battles)
    .set({
      opponentSessionId: sessionId,
      opponentUserId: userId,
      opponentDisplayName: displayName,
      opponentJoinedAt: now,
      opponentStartedAt: now,
      status: 'in_progress',
    })
    .where(eq(schema.battles.id, battleId));

  const updated = await rowById(battleId);
  if (!updated) throw new Error('battle vanished after join');
  return rowToBattle(updated);
}

export async function submitToBattle(
  battleId: string,
  sessionId: string,
  userId: string | null,
  code: string,
  language: Language,
): Promise<Battle> {
  const row = await rowById(battleId);
  if (!row) throw new HttpError(404, 'battle_not_found');
  const isHost = row.hostSessionId === sessionId;
  const isOpponent = row.opponentSessionId === sessionId;
  if (!isHost && !isOpponent) throw new HttpError(403, 'not_a_participant');
  if (row.status === 'complete') throw new HttpError(409, 'battle_already_complete');

  const startedAt = isHost ? row.hostStartedAt : row.opponentStartedAt;
  if (!startedAt) throw new HttpError(409, 'not_started');
  const elapsed = Date.now() - new Date(startedAt).getTime();
  if (elapsed > row.perPlayerBudgetMs) throw new HttpError(409, 'time_expired');

  const submission = await scoreAndStoreSubmission({
    sessionId,
    userId,
    problemId: row.problemId,
    problemSource: row.problemSource as ProblemSource,
    code,
    language,
    durationMs: elapsed,
    enforceAllPass: true,
  });

  const now = new Date().toISOString();
  if (isHost) {
    await db
      .update(schema.battles)
      .set({
        hostSubmittedAt: now,
        hostSubmissionId: submission.id,
        hostScore: submission.qualityScore,
      })
      .where(eq(schema.battles.id, battleId));
  } else {
    await db
      .update(schema.battles)
      .set({
        opponentSubmittedAt: now,
        opponentSubmissionId: submission.id,
        opponentScore: submission.qualityScore,
      })
      .where(eq(schema.battles.id, battleId));
  }

  let updated = await rowById(battleId);
  if (!updated) throw new Error('battle vanished after submit');

  if (updated.hostSubmissionId && updated.opponentSubmissionId) {
    await resolveBattle(updated);
    updated = await rowById(battleId);
  }

  return rowToBattle(updated!);
}

async function resolveBattle(row: typeof schema.battles.$inferSelect): Promise<void> {
  // Mutex: if another caller is already resolving this battle, await it and return.
  // Prevents double adjudication (AI quota burn) and double ELO mutation on concurrent polls.
  const existing = resolving.get(row.id);
  if (existing) {
    await existing;
    return;
  }

  const task = (async () => {
    // Re-read inside the lock in case status flipped between the caller's read and lock acquisition.
    const fresh = await rowById(row.id);
    if (!fresh || fresh.status === 'complete') return;

    let hostFeedback = '';
    let opponentFeedback = '';
    let hostPassed = 0;
    let opponentPassed = 0;
    let totalTests = 0;

    if (fresh.hostSubmissionId) {
      const r = await db
        .select()
        .from(schema.submissions)
        .where(eq(schema.submissions.id, fresh.hostSubmissionId))
        .limit(1);
      if (r[0]) {
        const s = rowToSubmission(r[0]);
        hostFeedback = s.feedback;
        hostPassed = s.serverResults.passed;
        totalTests = s.serverResults.passed + s.serverResults.failed;
      }
    }
    if (fresh.opponentSubmissionId) {
      const r = await db
        .select()
        .from(schema.submissions)
        .where(eq(schema.submissions.id, fresh.opponentSubmissionId))
        .limit(1);
      if (r[0]) {
        const s = rowToSubmission(r[0]);
        opponentFeedback = s.feedback;
        opponentPassed = s.serverResults.passed;
      }
    }

    const ai = getAIService();
    const decision = await resolveWithAdjudicator(
      {
        hostSessionId: fresh.hostSessionId,
        opponentSessionId: fresh.opponentSessionId ?? null,
        hostScore: fresh.hostScore ?? 0,
        opponentScore: fresh.opponentScore ?? 0,
        hostSubmittedAt: fresh.hostSubmittedAt,
        opponentSubmittedAt: fresh.opponentSubmittedAt,
        hostFeedback,
        opponentFeedback,
        hostPassed,
        opponentPassed,
        totalTests,
      },
      (req) => ai.adjudicateBattle(req),
    );

    await db
      .update(schema.battles)
      .set({ status: decision.status, winnerSessionId: decision.winnerSessionId })
      .where(eq(schema.battles.id, fresh.id));

    if (decision.status === 'complete' && fresh.hostUserId && fresh.opponentUserId) {
      let outcome: EloOutcome = 'draw';
      if (decision.winnerSessionId === fresh.hostSessionId) outcome = 'host';
      else if (decision.winnerSessionId === fresh.opponentSessionId) outcome = 'opponent';
      await applyBattleElo({
        battleId: fresh.id,
        hostUserId: fresh.hostUserId,
        opponentUserId: fresh.opponentUserId,
        outcome,
      });
    }
  })();

  resolving.set(row.id, task);
  try {
    await task;
  } finally {
    resolving.delete(row.id);
  }
}

export async function getBattleById(id: string): Promise<Battle | null> {
  let row = await rowById(id);
  if (!row) return null;
  if (row.status !== 'complete' && shouldAutoComplete(row)) {
    await resolveBattle(row);
    row = await rowById(id);
    if (!row) return null;
  }
  return rowToBattle(row);
}

function shouldAutoComplete(row: typeof schema.battles.$inferSelect): boolean {
  // If both have submitted, resolveBattle already runs in submit path. Defensive.
  if (row.hostSubmissionId && row.opponentSubmissionId) return true;

  const now = Date.now();
  const hostExpired = isExpired(row.hostStartedAt, row.hostSubmittedAt, row.perPlayerBudgetMs, now);
  const oppExpired =
    !!row.opponentSessionId &&
    isExpired(row.opponentStartedAt, row.opponentSubmittedAt, row.perPlayerBudgetMs, now);

  // Battle done when:
  // - Both expired (no submit, neither wins) → draw
  // - Host submitted + opponent expired → host wins
  // - Opponent submitted + host expired → opponent wins
  // - Solo (no opponent yet) + host expired → mark expired
  if (!row.opponentSessionId) return hostExpired;
  if (row.hostSubmissionId && oppExpired) return true;
  if (row.opponentSubmissionId && hostExpired) return true;
  if (hostExpired && oppExpired) return true;
  return false;
}

function isExpired(
  startedAt: string | null,
  submittedAt: string | null,
  budget: number,
  now: number,
): boolean {
  if (!startedAt) return false;
  if (submittedAt) return false;
  return now - new Date(startedAt).getTime() > budget;
}

export async function getBattleProblem(battleId: string): Promise<ClientProblem | null> {
  const row = await rowById(battleId);
  if (!row) return null;
  if (row.problemSource === 'generated') {
    const g = await getGeneratedById(row.problemId);
    if (!g) return null;
    return generatedToClient(g);
  }
  return null;
}

async function rowById(id: string) {
  const rows = await db.select().from(schema.battles).where(eq(schema.battles.id, id)).limit(1);
  return rows[0] ?? null;
}

function rowToBattle(r: typeof schema.battles.$inferSelect): Battle {
  const now = Date.now();
  const host: BattleParticipant = {
    sessionId: r.hostSessionId,
    displayName: r.hostDisplayName ?? null,
    joinedAt: r.hostJoinedAt,
    startedAt: r.hostStartedAt,
    submittedAt: r.hostSubmittedAt,
    submissionId: r.hostSubmissionId,
    remainingMs: remaining(r.hostStartedAt, r.hostSubmittedAt, r.perPlayerBudgetMs, now),
  };
  const opponent: BattleParticipant | null = r.opponentSessionId
    ? {
        sessionId: r.opponentSessionId,
        displayName: r.opponentDisplayName ?? null,
        joinedAt: r.opponentJoinedAt!,
        startedAt: r.opponentStartedAt,
        submittedAt: r.opponentSubmittedAt,
        submissionId: r.opponentSubmissionId,
        remainingMs: remaining(
          r.opponentStartedAt,
          r.opponentSubmittedAt,
          r.perPlayerBudgetMs,
          now,
        ),
      }
    : null;

  return {
    id: r.id,
    status: r.status as BattleStatus,
    problemId: r.problemId,
    problemSource: r.problemSource as ProblemSource,
    language: r.language as Language,
    difficulty: r.difficulty as Difficulty,
    perPlayerBudgetMs: r.perPlayerBudgetMs,
    host,
    opponent,
    createdAt: r.createdAt,
    winnerSessionId: r.winnerSessionId,
    hostScore: r.hostScore,
    opponentScore: r.opponentScore,
  };
}

function remaining(
  startedAt: string | null,
  submittedAt: string | null,
  budget: number,
  now: number,
): number {
  if (!startedAt) return budget;
  if (submittedAt) {
    const elapsed = new Date(submittedAt).getTime() - new Date(startedAt).getTime();
    return Math.max(0, budget - elapsed);
  }
  const elapsed = now - new Date(startedAt).getTime();
  return Math.max(0, budget - elapsed);
}
