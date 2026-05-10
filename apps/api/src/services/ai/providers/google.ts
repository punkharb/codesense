import { google } from '@ai-sdk/google';
import { generateObject, generateText } from 'ai';
import { z } from 'zod';
import type { Language, ScoreCodeResult } from '@codesense/shared';
import type {
  AdjudicateInput,
  AdjudicateResult,
  AIService,
  GenerateSeed,
  GeneratedProblemBody,
  ScoreCodeInput,
  TranslateStarterInput,
} from '../types.js';
import { MockProvider } from './mock.js';
import { buildRubricMatches, computeQualityScore, correctnessFromResults } from '../scoring.js';
import { logger } from '../../../lib/logger.js';

const judgeModel = process.env.GOOGLE_MODEL_JUDGE ?? 'gemini-2.0-flash';
const feedbackModel = process.env.GOOGLE_MODEL_FEEDBACK ?? 'gemini-2.5-flash';

const exampleSchema = z.object({
  input: z.string(),
  output: z.string(),
  explanation: z.string().optional(),
});

const testCaseSchema = z.object({
  id: z.string(),
  input: z.array(z.unknown()),
  expected: z.unknown(),
  hidden: z.boolean(),
  description: z.string().optional(),
});

const rubricSchema = z.object({
  dimensions: z.object({
    correctness: z.number(),
    complexity: z.number(),
    readability: z.number(),
    edgeCases: z.number(),
    idiomatic: z.number(),
  }),
  insights: z.array(
    z.object({
      id: z.string(),
      description: z.string(),
      weight: z.number(),
    }),
  ),
  expectedComplexity: z.object({ time: z.string(), space: z.string() }).optional(),
});

const generatedProblemSchema = z.object({
  title: z.string(),
  description: z.string(),
  examples: z.array(exampleSchema).min(1).max(5),
  starterCode: z.string(),
  language: z.enum(['typescript', 'javascript', 'python', 'java']),
  functionName: z.string(),
  testCases: z.array(testCaseSchema).min(3).max(10),
  rubric: rubricSchema,
});

const scoreSchema = z.object({
  qualityBreakdown: z.object({
    correctness: z.number().min(0).max(100),
    complexity: z.number().min(0).max(100),
    readability: z.number().min(0).max(100),
    edgeCases: z.number().min(0).max(100),
    idiomatic: z.number().min(0).max(100),
  }),
  rubricMatches: z.array(
    z.object({
      insightId: z.string(),
      matched: z.boolean(),
    }),
  ),
  feedback: z.string(),
  suggestions: z.array(z.string()).max(5),
});

const adjudicationSchema = z.object({
  winner: z.enum(['host', 'opponent', 'draw']),
  reason: z.string(),
});

export class GoogleProvider implements AIService {
  private fallback = new MockProvider();

  async generateProblem(seed: GenerateSeed): Promise<GeneratedProblemBody> {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      logger.warn('[ai/google] no key — using mock for generateProblem');
      return this.fallback.generateProblem(seed);
    }

    const language: Language = seed.language ?? 'typescript';
    const themeText = seed.theme ? ` Theme: ${seed.theme}.` : '';
    const langInstructions = languageInstructions(language);
    const prompt = `Generate a coding problem for a developer to solve.

Difficulty: ${seed.difficulty}.${themeText}
Language: ${language}.

${langInstructions}

Requirements:
- Provide between 3 and 10 testCases. Each testCase has an "input" which is an ARRAY of arguments to spread into the function (positional, JSON-serializable values), and "expected" which is the JSON-serializable return value. Mark roughly half as hidden:true.
- testCase inputs and expected values must use only JSON primitives (numbers, strings, booleans, arrays of those, objects of those). Do NOT use Java/Python-specific objects.
- Provide a "functionName" that matches the function in starterCode.
- Provide a rubric with dimensions { correctness:50, complexity:15, readability:10, edgeCases:15, idiomatic:10 } (these weights are fixed).
- Provide 3-6 rubric.insights that capture the NUANCED, PROBLEM-SPECIFIC design judgments a strong submission should demonstrate. Each insight should describe a tradeoff, a subtle edge case, an aliasing trap, an order-of-operations subtlety, a data-structure choice with reasoning, or a non-obvious failure mode unique to THIS problem.
- BAD insights (do NOT use): "Uses O(n) time", "Single pass", "Avoids nested loops", "Idiomatic code", "Well-typed", "Readable", "Good naming", "Handles edge cases" — these are mechanical or covered by quality dimensions.
- GOOD insights (do use this style): "Checks the map for the complement BEFORE inserting the current value, otherwise [3,3] would match itself", "Recognizes that touching intervals like [1,4] and [4,5] must merge — using < instead of <= here silently breaks the case", "Distinguishes the comparison key (lowercased + trimmed) from the output value (trimmed but original casing) — the requirement explicitly diverges".
- The point of insights is to reward THINKING about the problem's particulars, not to rephrase 'correctness' or 'speed'.
- Examples should be human-readable strings showing the input and output.
Return ONLY the JSON object matching the schema.`;

    try {
      const { object } = await generateObject({
        model: google(judgeModel),
        schema: generatedProblemSchema,
        prompt,
      });
      return object as GeneratedProblemBody;
    } catch (err) {
      logger.error({ err }, '[ai/google] generateProblem failed, falling back to mock');
      return this.fallback.generateProblem(seed);
    }
  }

  async scoreCode(input: ScoreCodeInput): Promise<ScoreCodeResult> {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return this.fallback.scoreCode(input);
    }

    const total = Math.max(1, input.serverResults.results.length);
    const correctness = correctnessFromResults(input.serverResults.passed, total);

    const insightList = input.rubric.insights
      .map((i) => `- ${i.id}: ${i.description} (weight ${i.weight})`)
      .join('\n');
    const testSummary = `${input.serverResults.passed} of ${total} tests passed${
      input.serverResults.timedOut ? ' (some timed out)' : ''
    }.`;

    const prompt = `You are reviewing a coding submission.

PROBLEM: ${input.problemTitle}
DESCRIPTION:
${input.problemDescription}

TEST RESULTS (server-verified, source of truth): ${testSummary}

USER CODE:
\`\`\`${input.language}
${input.code}
\`\`\`

INSIGHTS THE STRONG SOLUTION SHOULD HAVE:
${insightList}

Score the submission across 5 dimensions (each 0-100):
- correctness: USE THIS exact value: ${correctness}
- complexity: how appropriate is the time/space complexity for the problem
- readability: variable names, structure, control flow clarity
- edgeCases: empty input, null, large input, boundary handling
- idiomatic: language-appropriate patterns

For each insight, decide matched (true/false) based on whether the user's CODE actually implements or articulates that idea.

Provide a 2-3 sentence feedback paragraph and up to 5 specific suggestions.

Return ONLY the JSON object.`;

    try {
      const { object } = await generateObject({
        model: google(judgeModel),
        schema: scoreSchema,
        prompt,
      });

      const breakdown = { ...object.qualityBreakdown, correctness };
      const rubricMatches = buildRubricMatches(input.rubric.insights, object.rubricMatches);
      const qualityScore = computeQualityScore({
        breakdown,
        dimensions: input.rubric.dimensions,
        rubricMatches,
      });

      return {
        qualityScore,
        qualityBreakdown: breakdown,
        rubricMatches,
        feedback: object.feedback,
        suggestions: object.suggestions,
      };
    } catch (err) {
      logger.error({ err }, '[ai/google] scoreCode failed, falling back to mock');
      return this.fallback.scoreCode(input);
    }
  }

  async translateStarter(input: TranslateStarterInput): Promise<{ code: string }> {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return this.fallback.translateStarter(input);
    }
    const prompt = `Translate this code stub to ${input.targetLanguage}.

Problem: ${input.problemTitle}
Description: ${input.problemDescription}

Original (${input.sourceLanguage}):
\`\`\`${input.sourceLanguage}
${input.sourceCode}
\`\`\`

Requirements:
- Same function name: ${input.functionName}
- Same number/order of parameters with idiomatic types in ${input.targetLanguage}
- Function body should be a placeholder (return a sensible default value) with a "// your code here" or "# your code here" comment
- For Java: wrap in \`public class Solution { ... }\`, function MUST be \`public static\`
- For JavaScript: end with \`module.exports.${input.functionName} = ${input.functionName};\`
- Return ONLY the code, no markdown fences, no commentary.`;
    try {
      const { text } = await generateText({
        model: google(judgeModel),
        prompt,
        maxTokens: 400,
      });
      const cleaned = text
        .replace(/^```[a-zA-Z]*\n?/, '')
        .replace(/```\s*$/, '')
        .trim();
      return { code: cleaned + '\n' };
    } catch (err) {
      logger.error({ err }, '[ai/google] translateStarter failed, using fallback');
      return this.fallback.translateStarter(input);
    }
  }

  async adjudicateBattle(input: AdjudicateInput): Promise<AdjudicateResult> {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return this.fallback.adjudicateBattle(input);
    }

    if (Math.abs(input.hostScore - input.opponentScore) >= 5) {
      return this.fallback.adjudicateBattle(input);
    }

    try {
      const prompt = `Two players submitted code for the same problem. Decide the winner based on the data below.

HOST score ${input.hostScore} (passed ${input.hostPassed}/${input.totalTests}). Feedback: ${input.hostFeedback}
OPPONENT score ${input.opponentScore} (passed ${input.opponentPassed}/${input.totalTests}). Feedback: ${input.opponentFeedback}

Pick the winner ('host' or 'opponent') or 'draw' if they are truly equivalent. Give a one-sentence reason.`;
      const { object } = await generateObject({
        model: google(feedbackModel),
        schema: adjudicationSchema,
        prompt,
      });
      return object;
    } catch (err) {
      logger.error({ err }, '[ai/google] adjudicateBattle failed, falling back to mock');
      return this.fallback.adjudicateBattle(input);
    }
  }
}

export { generateText };

function languageInstructions(language: Language): string {
  switch (language) {
    case 'typescript':
      return `Provide a TypeScript starterCode block:
- Use \`export function NAME(...): RetType { ... }\`
- Include type annotations on parameters and return type
- Body should return a sensible default with a "// your code here" comment.`;
    case 'javascript':
      return `Provide a JavaScript starterCode block:
- Use \`function NAME(...) { ... }\` plus \`module.exports.NAME = NAME;\` at the bottom
- Body should return a sensible default with a "// your code here" comment.`;
    case 'python':
      return `Provide a Python 3 starterCode block:
- Use \`def NAME(...):\` at module top level
- Type hints optional
- Body should return a sensible default with a "# your code here" comment.`;
    case 'java':
      return `Provide a Java starterCode block:
- Wrap in \`public class Solution { ... }\`
- The function MUST be a \`public static\` method named exactly the functionName, e.g. \`public static int twoSum(int[] nums, int target)\`
- Use primitive types and arrays where natural; avoid generic Lists in the public signature when arrays would do
- Include a "// your code here" comment in the body.`;
  }
}
