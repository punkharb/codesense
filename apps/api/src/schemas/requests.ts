import { z } from 'zod';

export const sessionHeaderSchema = z.string().uuid();

export const generateProblemSchema = z.object({
  difficulty: z.enum(['easy', 'medium', 'hard']),
  theme: z.string().max(100).optional().nullable(),
  language: z.enum(['typescript', 'javascript', 'python', 'java']).default('typescript'),
});

export const submitSchema = z.object({
  problemId: z.string().min(1),
  problemSource: z.enum(['curated', 'generated']),
  code: z.string().min(1).max(50_000),
  language: z.enum(['typescript', 'javascript', 'python', 'java']),
  clientResults: z.unknown().optional(),
});

export const createBattleSchema = z.object({
  difficulty: z.enum(['easy', 'medium', 'hard']),
  theme: z.string().max(100).optional().nullable(),
  language: z.enum(['typescript', 'javascript', 'python', 'java']).default('typescript'),
  perPlayerBudgetMs: z
    .number()
    .int()
    .min(60_000)
    .max(60 * 60_000)
    .optional(),
});

export const translateStarterSchema = z.object({
  problemId: z.string().min(1),
  problemSource: z.enum(['curated', 'generated']),
  targetLanguage: z.enum(['typescript', 'javascript', 'python', 'java']),
});

export const battleSubmitSchema = z.object({
  code: z.string().min(1).max(50_000),
  language: z.enum(['typescript', 'javascript', 'python', 'java']),
  clientResults: z.unknown().optional(),
});

export type GenerateProblemRequest = z.infer<typeof generateProblemSchema>;
export type SubmitRequest = z.infer<typeof submitSchema>;
export type CreateBattleRequest = z.infer<typeof createBattleSchema>;
export type BattleSubmitRequest = z.infer<typeof battleSubmitSchema>;
