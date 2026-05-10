import { describe, it, expect, vi } from 'vitest';
import {
  preliminaryDecision,
  resolveWithAdjudicator,
  SCORE_GAP_AI_THRESHOLD,
  tieBreakBySubmitTime,
} from '../battle-resolver.js';

const baseInput = {
  hostSessionId: 'host',
  opponentSessionId: 'opp',
  hostScore: 50,
  opponentScore: 50,
  hostSubmittedAt: '2026-05-01T00:00:00.000Z',
  opponentSubmittedAt: '2026-05-01T00:01:00.000Z',
  hostFeedback: 'host feedback',
  opponentFeedback: 'opp feedback',
  hostPassed: 5,
  opponentPassed: 5,
  totalTests: 5,
};

describe('tieBreakBySubmitTime', () => {
  it('picks earlier host', () => {
    expect(tieBreakBySubmitTime('h', 'o', '2026-01-01T00:00:00Z', '2026-01-01T00:00:01Z')).toBe(
      'h',
    );
  });

  it('picks earlier opponent', () => {
    expect(tieBreakBySubmitTime('h', 'o', '2026-01-01T00:00:01Z', '2026-01-01T00:00:00Z')).toBe(
      'o',
    );
  });

  it('returns null on identical times', () => {
    expect(tieBreakBySubmitTime('h', 'o', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')).toBe(
      null,
    );
  });

  it('returns null when neither submitted', () => {
    expect(tieBreakBySubmitTime('h', 'o', null, null)).toBe(null);
  });
});

describe('preliminaryDecision', () => {
  it('flags need for AI when scores within threshold', () => {
    const out = preliminaryDecision({
      ...baseInput,
      hostScore: 80,
      opponentScore: 80 + SCORE_GAP_AI_THRESHOLD - 1,
    });
    expect(out.needsAi).toBe(true);
  });

  it('skips AI when score gap >= threshold', () => {
    const out = preliminaryDecision({ ...baseInput, hostScore: 90, opponentScore: 80 });
    expect(out.needsAi).toBe(false);
    expect(out.winnerSessionId).toBe('host');
  });

  it('tie-breaks by submit time when scores equal', () => {
    const out = preliminaryDecision(baseInput);
    expect(out.needsAi).toBe(false);
    expect(out.winnerSessionId).toBe('host');
  });

  it('marks status expired when there was no opponent', () => {
    const out = preliminaryDecision({
      ...baseInput,
      opponentSessionId: null,
      opponentSubmittedAt: null,
      hostScore: 80,
      opponentScore: 0,
    });
    expect(out.status).toBe('expired');
  });

  it('marks status complete when opponent existed', () => {
    const out = preliminaryDecision({ ...baseInput, hostScore: 80, opponentScore: 60 });
    expect(out.status).toBe('complete');
  });

  it('returns null winner when both submitted at same time and tied', () => {
    const out = preliminaryDecision({
      ...baseInput,
      opponentSubmittedAt: baseInput.hostSubmittedAt,
    });
    expect(out.winnerSessionId).toBe(null);
  });
});

describe('resolveWithAdjudicator', () => {
  it('uses preliminary decision and skips adjudicator when gap is wide', async () => {
    const ai = vi.fn().mockResolvedValue({ winner: 'opponent', reason: 'irrelevant' });
    const out = await resolveWithAdjudicator(
      { ...baseInput, hostScore: 90, opponentScore: 70 },
      ai,
    );
    expect(ai).not.toHaveBeenCalled();
    expect(out.winnerSessionId).toBe('host');
  });

  it('calls adjudicator when score gap < threshold and uses its decision', async () => {
    const ai = vi.fn().mockResolvedValue({ winner: 'opponent', reason: 'better edge cases' });
    const out = await resolveWithAdjudicator(
      { ...baseInput, hostScore: 82, opponentScore: 80 },
      ai,
    );
    expect(ai).toHaveBeenCalledOnce();
    expect(out.winnerSessionId).toBe('opp');
  });

  it('falls back to time tie-break when adjudicator returns draw', async () => {
    const ai = vi.fn().mockResolvedValue({ winner: 'draw', reason: 'tied' });
    const out = await resolveWithAdjudicator(
      {
        ...baseInput,
        hostScore: 81,
        opponentScore: 80,
        hostSubmittedAt: '2026-05-01T00:00:01Z',
        opponentSubmittedAt: '2026-05-01T00:00:00Z',
      },
      ai,
    );
    expect(out.winnerSessionId).toBe('opp');
  });
});
