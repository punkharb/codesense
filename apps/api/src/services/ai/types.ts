import type {
  Difficulty,
  Language,
  ProblemRubric,
  ProblemExample,
  TestCase,
  RunResults,
  ScoreCodeResult,
  RubricMatch,
} from '@codesense/shared';

export interface GenerateSeed {
  difficulty: Difficulty;
  theme?: string | null;
  language?: Language;
}

export interface GeneratedProblemBody {
  title: string;
  description: string;
  examples: ProblemExample[];
  starterCode: string;
  language: Language;
  functionName: string;
  testCases: TestCase[];
  rubric: ProblemRubric;
}

export interface ScoreCodeInput {
  code: string;
  language: Language;
  problemTitle: string;
  problemDescription: string;
  rubric: ProblemRubric;
  serverResults: RunResults;
}

export type { ScoreCodeResult, RubricMatch };

export interface AdjudicateInput {
  hostScore: number;
  opponentScore: number;
  hostFeedback: string;
  opponentFeedback: string;
  hostPassed: number;
  opponentPassed: number;
  totalTests: number;
}

export interface AdjudicateResult {
  winner: 'host' | 'opponent' | 'draw';
  reason: string;
}

export interface TranslateStarterInput {
  functionName: string;
  sourceCode: string;
  sourceLanguage: Language;
  targetLanguage: Language;
  problemTitle: string;
  problemDescription: string;
}

export interface AIService {
  generateProblem(seed: GenerateSeed): Promise<GeneratedProblemBody>;
  scoreCode(input: ScoreCodeInput): Promise<ScoreCodeResult>;
  adjudicateBattle(input: AdjudicateInput): Promise<AdjudicateResult>;
  translateStarter(input: TranslateStarterInput): Promise<{ code: string }>;
}
