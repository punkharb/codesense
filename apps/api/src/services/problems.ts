import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type {
  ClientProblem,
  CuratedProblemFile,
  ProblemSummary,
  TestCase,
} from '@codesense/shared';
import { curatedProblemFileSchema } from '../schemas/problem.js';
import { logger } from '../lib/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROBLEMS_DIR = path.resolve(
  process.env.PROBLEMS_DIR ?? path.join(__dirname, '../../../../data/problems'),
);

// Cache invalidates on tsx watch reload.
let cache: Map<string, CuratedProblemFile> | null = null;

function loadAll(): Map<string, CuratedProblemFile> {
  if (cache) return cache;
  const map = new Map<string, CuratedProblemFile>();

  if (!fs.existsSync(PROBLEMS_DIR)) {
    logger.warn({ dir: PROBLEMS_DIR }, '[problems] directory missing');
    cache = map;
    return cache;
  }

  const files = fs.readdirSync(PROBLEMS_DIR).filter((f) => f.endsWith('.json'));
  for (const file of files) {
    const full = path.join(PROBLEMS_DIR, file);
    try {
      const raw = JSON.parse(fs.readFileSync(full, 'utf8'));
      const parsed = curatedProblemFileSchema.parse(raw) as CuratedProblemFile;
      if (map.has(parsed.id)) {
        throw new Error(`duplicate problem id "${parsed.id}" in ${file}`);
      }
      map.set(parsed.id, parsed);
    } catch (err) {
      logger.error({ file, err }, '[problems] failed to load');
      throw err;
    }
  }

  logger.info({ count: map.size, dir: PROBLEMS_DIR }, '[problems] loaded curated');
  cache = map;
  return cache;
}

export function listCuratedSummaries(): ProblemSummary[] {
  return Array.from(loadAll().values()).map((p) => ({
    id: p.id,
    source: 'curated',
    title: p.title,
    difficulty: p.difficulty,
    tags: p.tags,
  }));
}

export function getCuratedServer(id: string): CuratedProblemFile | null {
  return loadAll().get(id) ?? null;
}

export function toClientProblem(p: CuratedProblemFile): ClientProblem {
  return {
    id: p.id,
    source: 'curated',
    title: p.title,
    difficulty: p.difficulty,
    tags: p.tags,
    description: p.description,
    examples: p.examples,
    starterCode: p.starterCode,
    startersByLang: p.startersByLang,
    language: p.language,
    functionName: p.functionName,
    visibleTestCases: p.testCases.filter((t) => !t.hidden).map((t) => stripHidden(t)),
    hiddenTestCount: p.testCases.filter((t) => t.hidden).length,
  };
}

export function stripHidden(t: TestCase): Omit<TestCase, 'hidden'> {
  const { hidden: _hidden, ...rest } = t;
  return rest;
}
