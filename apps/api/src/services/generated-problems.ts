import { eq } from 'drizzle-orm';
import type {
  ClientProblem,
  GeneratedProblemFull,
  ProblemExample,
  ProblemRubric,
  TestCase,
} from '@codesense/shared';
import { db, schema } from '../db/client.js';
import { getAIService } from './ai/index.js';
import { stripHidden } from './problems.js';
import type { GenerateSeed } from './ai/types.js';

export async function generateAndStore(
  seed: GenerateSeed,
  sessionId: string,
  userId: string | null = null,
): Promise<GeneratedProblemFull> {
  const ai = getAIService();
  const body = await ai.generateProblem(seed);

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  const row: GeneratedProblemFull = {
    id,
    source: 'generated',
    sessionId,
    difficulty: seed.difficulty,
    theme: seed.theme ?? null,
    title: body.title,
    description: body.description,
    examples: body.examples,
    starterCode: body.starterCode,
    language: body.language,
    functionName: body.functionName,
    testCases: body.testCases,
    rubric: body.rubric,
    createdAt,
  };

  await db.insert(schema.generatedProblems).values({
    id,
    sessionId,
    userId,
    difficulty: seed.difficulty,
    theme: seed.theme ?? null,
    language: body.language,
    title: body.title,
    functionName: body.functionName,
    description: body.description,
    examples: body.examples,
    starterCode: body.starterCode,
    testCases: body.testCases,
    rubric: body.rubric,
    createdAt,
  });

  return row;
}

export async function getGeneratedById(id: string): Promise<GeneratedProblemFull | null> {
  const rows = await db
    .select()
    .from(schema.generatedProblems)
    .where(eq(schema.generatedProblems.id, id))
    .limit(1);
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id,
    source: 'generated',
    sessionId: r.sessionId,
    difficulty: r.difficulty as GeneratedProblemFull['difficulty'],
    theme: r.theme ?? null,
    title: r.title,
    description: r.description,
    examples: r.examples as ProblemExample[],
    starterCode: r.starterCode,
    language: r.language as GeneratedProblemFull['language'],
    functionName: r.functionName,
    testCases: r.testCases as TestCase[],
    rubric: r.rubric as ProblemRubric,
    createdAt: r.createdAt,
  };
}

export function toClientProblem(p: GeneratedProblemFull): ClientProblem {
  return {
    id: p.id,
    source: 'generated',
    title: p.title,
    difficulty: p.difficulty,
    theme: p.theme,
    description: p.description,
    examples: p.examples,
    starterCode: p.starterCode,
    language: p.language,
    functionName: p.functionName,
    visibleTestCases: p.testCases.filter((t) => !t.hidden).map((t) => stripHidden(t)),
    hiddenTestCount: p.testCases.filter((t) => t.hidden).length,
  };
}
