import type { BattleStatus } from '@codesense/shared';
import type { AdjudicateInput, AdjudicateResult } from './ai/types.js';

export interface BattleResolverInput {
  hostSessionId: string;
  opponentSessionId: string | null;
  hostScore: number | null;
  opponentScore: number | null;
  hostSubmittedAt: string | null;
  opponentSubmittedAt: string | null;
  hostFeedback: string;
  opponentFeedback: string;
  hostPassed: number;
  opponentPassed: number;
  totalTests: number;
}

export interface BattleResolverOutput {
  winnerSessionId: string | null;
  status: BattleStatus;
  needsAi: boolean;
}

export const SCORE_GAP_AI_THRESHOLD = 5;

export function tieBreakBySubmitTime(
  hostSessionId: string,
  opponentSessionId: string | null,
  hostSubmittedAt: string | null,
  opponentSubmittedAt: string | null,
): string | null {
  const hostTime = hostSubmittedAt ? new Date(hostSubmittedAt).getTime() : Number.POSITIVE_INFINITY;
  const oppTime = opponentSubmittedAt
    ? new Date(opponentSubmittedAt).getTime()
    : Number.POSITIVE_INFINITY;
  if (hostTime < oppTime) return hostSessionId;
  if (oppTime < hostTime) return opponentSessionId;
  return null;
}

export function preliminaryDecision(input: BattleResolverInput): BattleResolverOutput {
  const hostScore = input.hostScore ?? 0;
  const oppScore = input.opponentScore ?? 0;
  const gap = Math.abs(hostScore - oppScore);
  const status: BattleStatus = input.opponentSessionId ? 'complete' : 'expired';

  if (gap === 0) {
    return {
      winnerSessionId: tieBreakBySubmitTime(
        input.hostSessionId,
        input.opponentSessionId,
        input.hostSubmittedAt,
        input.opponentSubmittedAt,
      ),
      status,
      needsAi: false,
    };
  }
  if (gap >= SCORE_GAP_AI_THRESHOLD) {
    return {
      winnerSessionId: hostScore > oppScore ? input.hostSessionId : input.opponentSessionId,
      status,
      needsAi: false,
    };
  }
  return { winnerSessionId: null, status, needsAi: true };
}

export async function resolveWithAdjudicator(
  input: BattleResolverInput,
  adjudicate: (req: AdjudicateInput) => Promise<AdjudicateResult>,
): Promise<BattleResolverOutput> {
  const prelim = preliminaryDecision(input);
  if (!prelim.needsAi) return prelim;

  const adj = await adjudicate({
    hostScore: input.hostScore ?? 0,
    opponentScore: input.opponentScore ?? 0,
    hostFeedback: input.hostFeedback,
    opponentFeedback: input.opponentFeedback,
    hostPassed: input.hostPassed,
    opponentPassed: input.opponentPassed,
    totalTests: input.totalTests,
  });

  let winnerSessionId: string | null = null;
  if (adj.winner === 'host') winnerSessionId = input.hostSessionId;
  else if (adj.winner === 'opponent') winnerSessionId = input.opponentSessionId;
  else {
    winnerSessionId = tieBreakBySubmitTime(
      input.hostSessionId,
      input.opponentSessionId,
      input.hostSubmittedAt,
      input.opponentSubmittedAt,
    );
  }
  return { winnerSessionId, status: prelim.status, needsAi: true };
}
