import { z } from 'zod';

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

const insightSchema = z.object({
  id: z.string(),
  description: z.string(),
  weight: z.number().int().nonnegative(),
});

const rubricSchema = z.object({
  dimensions: z.object({
    correctness: z.number(),
    complexity: z.number(),
    readability: z.number(),
    edgeCases: z.number(),
    idiomatic: z.number(),
  }),
  insights: z.array(insightSchema).min(1),
  expectedComplexity: z.object({ time: z.string(), space: z.string() }).optional(),
});

export const curatedProblemFileSchema = z.object({
  id: z.string().min(1),
  source: z.literal('curated'),
  title: z.string(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  tags: z.array(z.string()),
  language: z.enum(['typescript', 'javascript', 'python', 'java']),
  functionName: z.string(),
  description: z.string(),
  examples: z.array(exampleSchema),
  starterCode: z.string(),
  startersByLang: z
    .record(z.enum(['typescript', 'javascript', 'python', 'java']), z.string())
    .optional(),
  testCases: z.array(testCaseSchema).min(1),
  rubric: rubricSchema,
});

export type CuratedProblemFileType = z.infer<typeof curatedProblemFileSchema>;
