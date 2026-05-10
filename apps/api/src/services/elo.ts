import { eq } from 'drizzle-orm';
import { db, schema } from '../db/client.js';

export const ELO_K = 24;
export const ELO_DEFAULT = 1200;

export type EloOutcome = 'host' | 'opponent' | 'draw';

export interface EloUpdate {
  hostBefore: number;
  opponentBefore: number;
  hostAfter: number;
  opponentAfter: number;
  hostDelta: number;
  opponentDelta: number;
}

export function expectedScore(rating: number, opponent: number): number {
  return 1 / (1 + Math.pow(10, (opponent - rating) / 400));
}

export function applyElo(
  hostRating: number,
  opponentRating: number,
  outcome: EloOutcome,
  k = ELO_K,
): EloUpdate {
  const expectedHost = expectedScore(hostRating, opponentRating);
  const actualHost = outcome === 'host' ? 1 : outcome === 'draw' ? 0.5 : 0;
  const hostDelta = Math.round(k * (actualHost - expectedHost));
  const opponentDelta = -hostDelta;
  return {
    hostBefore: hostRating,
    opponentBefore: opponentRating,
    hostAfter: hostRating + hostDelta,
    opponentAfter: opponentRating + opponentDelta,
    hostDelta,
    opponentDelta,
  };
}

interface BattleEloInput {
  battleId: string;
  hostUserId: string | null;
  opponentUserId: string | null;
  outcome: EloOutcome;
}

export async function applyBattleElo(input: BattleEloInput): Promise<EloUpdate | null> {
  if (!input.hostUserId || !input.opponentUserId) return null;

  const hostRow = (
    await db.select().from(schema.users).where(eq(schema.users.id, input.hostUserId)).limit(1)
  )[0];
  const oppRow = (
    await db.select().from(schema.users).where(eq(schema.users.id, input.opponentUserId)).limit(1)
  )[0];
  if (!hostRow || !oppRow) return null;

  const update = applyElo(hostRow.eloRating, oppRow.eloRating, input.outcome);

  await db
    .update(schema.users)
    .set({
      eloRating: update.hostAfter,
      peakElo: Math.max(hostRow.peakElo, update.hostAfter),
    })
    .where(eq(schema.users.id, input.hostUserId));
  await db
    .update(schema.users)
    .set({
      eloRating: update.opponentAfter,
      peakElo: Math.max(oppRow.peakElo, update.opponentAfter),
    })
    .where(eq(schema.users.id, input.opponentUserId));
  await db
    .update(schema.battles)
    .set({
      hostEloDelta: update.hostDelta,
      opponentEloDelta: update.opponentDelta,
    })
    .where(eq(schema.battles.id, input.battleId));

  return update;
}
