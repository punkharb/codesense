export type Difficulty = 'easy' | 'medium' | 'hard';

export type Language = 'typescript' | 'javascript' | 'python' | 'java';

export type ProblemSource = 'curated' | 'generated';

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface TestCase {
  id: string;
  input: unknown[];
  expected: unknown;
  hidden: boolean;
  description?: string;
}

export interface RubricInsight {
  id: string;
  description: string;
  weight: number;
}

export interface RubricDimensions {
  correctness: number;
  complexity: number;
  readability: number;
  edgeCases: number;
  idiomatic: number;
}

export interface ProblemRubric {
  dimensions: RubricDimensions;
  insights: RubricInsight[];
  expectedComplexity?: { time: string; space: string };
}

export interface CuratedProblemFile {
  id: string;
  source: 'curated';
  title: string;
  difficulty: Difficulty;
  tags: string[];
  description: string;
  examples: ProblemExample[];
  starterCode: string;
  startersByLang?: Partial<Record<Language, string>>;
  language: Language;
  functionName: string;
  testCases: TestCase[];
  rubric: ProblemRubric;
}

export interface GeneratedProblemFull {
  id: string;
  source: 'generated';
  sessionId: string;
  difficulty: Difficulty;
  theme: string | null;
  title: string;
  description: string;
  examples: ProblemExample[];
  starterCode: string;
  language: Language;
  functionName: string;
  testCases: TestCase[];
  rubric: ProblemRubric;
  createdAt: string;
}

export type ProblemFull = CuratedProblemFile | GeneratedProblemFull;

export interface ClientProblem {
  id: string;
  source: ProblemSource;
  title: string;
  difficulty: Difficulty;
  tags?: string[];
  theme?: string | null;
  description: string;
  examples: ProblemExample[];
  starterCode: string;
  startersByLang?: Partial<Record<Language, string>>;
  language: Language;
  functionName: string;
  visibleTestCases: Array<Omit<TestCase, 'hidden'>>;
  hiddenTestCount: number;
}

export interface ProblemSummary {
  id: string;
  source: ProblemSource;
  title: string;
  difficulty: Difficulty;
  tags?: string[];
}

export interface TestResult {
  testId: string;
  passed: boolean;
  durationMs: number;
  error?: string;
  actual?: unknown;
  expected?: unknown;
  hidden: boolean;
}

export interface RunResults {
  results: TestResult[];
  passed: number;
  failed: number;
  totalDurationMs: number;
  timedOut: boolean;
  compileError?: string;
}

export interface QualityBreakdown {
  correctness: number;
  complexity: number;
  readability: number;
  edgeCases: number;
  idiomatic: number;
}

export interface RubricMatch {
  insightId: string;
  description: string;
  matched: boolean;
  weight: number;
}

export interface ScoreCodeResult {
  qualityScore: number;
  qualityBreakdown: QualityBreakdown;
  rubricMatches: RubricMatch[];
  feedback: string;
  suggestions: string[];
}

export interface SubmitRequest {
  problemId: string;
  problemSource: ProblemSource;
  code: string;
  language: Language;
  clientResults?: RunResults;
}

export interface Submission {
  id: string;
  sessionId: string;
  problemId: string;
  problemSource: ProblemSource;
  problemTitle: string;
  code: string;
  language: Language;
  serverResults: RunResults;
  qualityScore: number;
  qualityBreakdown: QualityBreakdown;
  rubricMatches: RubricMatch[];
  feedback: string;
  suggestions: string[];
  durationMs: number;
  createdAt: string;
  earnedAchievements?: string[];
}

export interface SubmissionListItem {
  id: string;
  problemId: string;
  problemSource: ProblemSource;
  problemTitle: string;
  qualityScore: number;
  passed: number;
  failed: number;
  language: Language;
  createdAt: string;
}

export type BattleStatus = 'open' | 'in_progress' | 'complete' | 'expired';

export interface BattleParticipant {
  sessionId: string;
  displayName: string | null;
  joinedAt: string;
  startedAt: string | null;
  submittedAt: string | null;
  submissionId: string | null;
  remainingMs: number;
}

export interface Battle {
  id: string;
  status: BattleStatus;
  problemId: string;
  problemSource: ProblemSource;
  language: Language;
  difficulty: Difficulty;
  perPlayerBudgetMs: number;
  host: BattleParticipant;
  opponent: BattleParticipant | null;
  createdAt: string;
  winnerSessionId: string | null;
  hostScore: number | null;
  opponentScore: number | null;
}

export interface BattleSubmitRequest {
  code: string;
  language: Language;
  clientResults?: RunResults;
}

export interface BattleResult {
  battle: Battle;
  problem: ClientProblem;
  hostSubmission: Submission | null;
  opponentSubmission: Submission | null;
  isHost: boolean;
  winner: 'host' | 'opponent' | 'draw' | null;
}

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'TESTS_FAILING'
  | 'RATE_LIMITED'
  | 'QUOTA_EXCEEDED'
  | 'INTERNAL';

export interface ApiError {
  error: string;
  code: ErrorCode;
  requestId?: string;
  issues?: unknown;
  details?: unknown;
  retryAfterSec?: number;
}

export interface BattleTestsFailingDetails {
  passed: number;
  failed: number;
  total: number;
  compileError: string | null;
  visibleResults: TestResult[];
}
