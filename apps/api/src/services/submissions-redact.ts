import type { RunResults, Submission, TestResult } from '@codesense/shared';

/**
 * Strip sensitive fields from hidden test results before sending to a client.
 *
 * Why: CLAUDE.md `DO NOT` rules require that hidden test cases never leak to
 * the client. The sandbox runners emit `TestResult` with `actual`, `expected`,
 * and `error` for failing cases — that data effectively reveals the hidden
 * test's input/output. We keep `testId`, `passed`, `durationMs`, and `hidden`
 * so the client can still display pass/fail counts and pacing, but strip
 * everything that would expose the test contents.
 *
 * The entry is NOT removed — the client still needs the per-result hidden
 * pass/fail signal for the results UI.
 */
export function stripHiddenFromResults(serverResults: RunResults): RunResults {
  return {
    ...serverResults,
    results: serverResults.results.map((r) => redactResult(r)),
  };
}

function redactResult(r: TestResult): TestResult {
  if (!r.hidden) return r;
  return {
    testId: r.testId,
    passed: r.passed,
    durationMs: r.durationMs,
    hidden: true,
  };
}

/**
 * Build a client-safe copy of a Submission, redacting hidden test details
 * from `serverResults`. The DB row is left intact (full detail preserved for
 * debugging / future re-scoring) — only the response payload is sanitized.
 */
export function redactSubmissionForClient(submission: Submission): Submission {
  return {
    ...submission,
    serverResults: stripHiddenFromResults(submission.serverResults),
  };
}
