import { desc, eq, sql } from 'drizzle-orm';
import type {
  Language,
  ProblemSource,
  QualityBreakdown,
  RubricMatch,
  RunResults,
  Submission,
  SubmissionListItem,
  TestCase,
} from '@codesense/shared';
import { db, schema } from '../db/client.js';
import { runUserCode } from './sandbox/runner.js';
import { getAIService } from './ai/index.js';
import { getCuratedServer } from './problems.js';
import { getGeneratedById } from './generated-problems.js';
import { HttpError } from '../lib/http-error.js';

export { HttpError };

export interface ScoreSubmissionInput {
  sessionId: string;
  userId?: string | null;
  problemId: string;
  problemSource: ProblemSource;
  code: string;
  language: Language;
  durationMs?: number;
  enforceAllPass?: boolean;
}

interface ResolvedProblem {
  title: string;
  description: string;
  functionName: string;
  testCases: TestCase[];
  rubric: import('@codesense/shared').ProblemRubric;
}

async function resolveProblem(
  problemId: string,
  source: ProblemSource,
): Promise<ResolvedProblem | null> {
  if (source === 'curated') {
    const p = getCuratedServer(problemId);
    if (!p) return null;
    return {
      title: p.title,
      description: p.description,
      functionName: p.functionName,
      testCases: p.testCases,
      rubric: p.rubric,
    };
  }
  const g = await getGeneratedById(problemId);
  if (!g) return null;
  return {
    title: g.title,
    description: g.description,
    functionName: g.functionName,
    testCases: g.testCases,
    rubric: g.rubric,
  };
}

export async function scoreAndStoreSubmission(input: ScoreSubmissionInput): Promise<Submission> {
  const problem = await resolveProblem(input.problemId, input.problemSource);
  if (!problem) {
    throw new HttpError(404, 'problem_not_found');
  }

  const serverResults = await runUserCode({
    code: input.code,
    language: input.language,
    functionName: problem.functionName,
    testCases: problem.testCases,
  });

  const totalTests = serverResults.results.length || problem.testCases.length;
  const allFail = serverResults.passed === 0;
  const compileError = !!serverResults.compileError;

  if (input.enforceAllPass) {
    const allPassed =
      !compileError && serverResults.failed === 0 && serverResults.passed === totalTests;
    if (!allPassed) {
      const visibleResults = serverResults.results.filter((r) => !r.hidden);
      throw new HttpError(422, 'tests_failing', 'TESTS_FAILING', {
        passed: serverResults.passed,
        failed: serverResults.failed,
        total: totalTests,
        compileError: serverResults.compileError ?? null,
        visibleResults,
      });
    }
  }

  const rawScore = compileError
    ? buildShortCircuitScore(
        'compile',
        serverResults.compileError ?? 'Compile error',
        problem.rubric,
      )
    : allFail
      ? buildShortCircuitScore(
          'all_fail',
          `All ${totalTests} tests fail. Fix correctness before scoring quality.`,
          problem.rubric,
        )
      : await getAIService().scoreCode({
          code: input.code,
          language: input.language,
          problemTitle: problem.title,
          problemDescription: problem.description,
          rubric: problem.rubric,
          serverResults,
        });

  const score = {
    ...rawScore,
    rubricMatches: filterGenericInsights(rawScore.rubricMatches),
  };

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  await db.insert(schema.submissions).values({
    id,
    sessionId: input.sessionId,
    userId: input.userId ?? null,
    problemId: input.problemId,
    problemSource: input.problemSource,
    problemTitle: problem.title,
    code: input.code,
    language: input.language,
    serverResults,
    qualityScore: score.qualityScore,
    qualityBreakdown: score.qualityBreakdown,
    rubricMatches: score.rubricMatches,
    feedback: score.feedback,
    suggestions: score.suggestions,
    durationMs: input.durationMs ?? 0,
    createdAt,
  });

  let earnedAchievements: string[] = [];
  if (input.userId) {
    try {
      const { evaluateAchievements } = await import('./achievements.js');
      earnedAchievements = await evaluateAchievements(input.userId);
    } catch (err) {
      // achievements failure must not break submission
      console.error('[achievements] evaluate failed', err);
    }
  }

  const submission: Submission = {
    id,
    sessionId: input.sessionId,
    problemId: input.problemId,
    problemSource: input.problemSource,
    problemTitle: problem.title,
    code: input.code,
    language: input.language,
    serverResults,
    qualityScore: score.qualityScore,
    qualityBreakdown: score.qualityBreakdown,
    rubricMatches: score.rubricMatches,
    feedback: score.feedback,
    suggestions: score.suggestions,
    durationMs: input.durationMs ?? 0,
    createdAt,
    earnedAchievements,
  };

  return submission;
}

export async function getSubmissionForSession(
  id: string,
  sessionId: string,
): Promise<{ submission: Submission; isOwner: boolean } | null> {
  const rows = await db
    .select()
    .from(schema.submissions)
    .where(eq(schema.submissions.id, id))
    .limit(1);
  const r = rows[0];
  if (!r) return null;
  const submission = rowToSubmission(r);
  return { submission, isOwner: r.sessionId === sessionId };
}

export async function listHistoryForSession(
  sessionId: string,
  userId?: string,
): Promise<SubmissionListItem[]> {
  const rows = await db
    .select()
    .from(schema.submissions)
    .where(
      userId
        ? sql`(${schema.submissions.userId} = ${userId} OR ${schema.submissions.sessionId} = ${sessionId})`
        : eq(schema.submissions.sessionId, sessionId),
    )
    .orderBy(desc(schema.submissions.createdAt))
    .limit(100);

  return rows.map((r) => {
    const sr = r.serverResults as RunResults;
    return {
      id: r.id,
      problemId: r.problemId,
      problemSource: r.problemSource as ProblemSource,
      problemTitle: r.problemTitle,
      qualityScore: r.qualityScore,
      passed: sr.passed,
      failed: sr.failed,
      language: r.language as Language,
      createdAt: r.createdAt,
    };
  });
}

export function rowToSubmission(r: typeof schema.submissions.$inferSelect): Submission {
  return {
    id: r.id,
    sessionId: r.sessionId,
    problemId: r.problemId,
    problemSource: r.problemSource as ProblemSource,
    problemTitle: r.problemTitle,
    code: r.code,
    language: r.language as Language,
    serverResults: r.serverResults as RunResults,
    qualityScore: r.qualityScore,
    qualityBreakdown: r.qualityBreakdown as QualityBreakdown,
    rubricMatches: r.rubricMatches as RubricMatch[],
    feedback: r.feedback,
    suggestions: r.suggestions as string[],
    durationMs: r.durationMs,
    createdAt: r.createdAt,
  };
}

const GENERIC_INSIGHT_PATTERNS = [
  /\bidiomatic\b/i,
  /\bwell[-\s]?typed\b/i,
  /\btype[-\s]?safety\b/i,
  /\btypescript\b/i,
  /\breadab/i,
  /\bgood\s+naming\b/i,
  /\bclean\s+code\b/i,
  /\bfollows?\s+conventions?\b/i,
  /\bappropriate\s+language\s+features\b/i,
  /\bmodern\s+(js|ts|javascript|typescript)\b/i,
];

function filterGenericInsights<T extends { description: string; insightId: string }>(
  matches: T[],
): T[] {
  return matches.filter((m) => {
    const text = `${m.insightId} ${m.description}`;
    return !GENERIC_INSIGHT_PATTERNS.some((re) => re.test(text));
  });
}

function buildShortCircuitScore(
  kind: 'compile' | 'all_fail',
  message: string,
  rubric: import('@codesense/shared').ProblemRubric,
) {
  const breakdown = {
    correctness: 0,
    complexity: 0,
    readability: 0,
    edgeCases: 0,
    idiomatic: 0,
  };
  const rubricMatches = rubric.insights.map((i) => ({
    insightId: i.id,
    description: i.description,
    matched: false,
    weight: i.weight,
  }));
  const feedback =
    kind === 'compile'
      ? `Code did not compile or load: ${message}. Fix syntax/structure errors, then resubmit. Skipped AI review to save time.`
      : `${message} Got 0 of ${rubric.insights.length > 0 ? rubric.insights.length : ''} core checks. Skipped AI review to save time — once any tests pass, the AI will analyze your code.`;
  const suggestions =
    kind === 'compile'
      ? [
          'Read the runtime error above carefully — usually it points to the exact line.',
          'For Java: ensure your class is named Solution and the function is public static.',
          'For TS/JS: ensure the function is exported (`export function ...` or `module.exports`).',
        ]
      : [
          'Run through the visible test cases by hand to find the wrong assumption.',
          'Print out intermediate values during local testing to trace the bug.',
          'Consider edge cases: empty input, single element, duplicates.',
        ];
  return {
    qualityScore: 0,
    qualityBreakdown: breakdown,
    rubricMatches,
    feedback,
    suggestions,
  };
}
