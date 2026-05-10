import type { RunResults, TestCase, Language } from '@codesense/shared';
import { runJsLike } from './js-runner.js';
import { runPython } from './py-runner.js';
import { runJava } from './java-runner.js';

interface RunInput {
  code: string;
  language: Language;
  functionName: string;
  testCases: TestCase[];
}

export async function runUserCode(input: RunInput): Promise<RunResults> {
  switch (input.language) {
    case 'typescript':
    case 'javascript':
      return runJsLike({ ...input, language: input.language });
    case 'python':
      return runPython(input);
    case 'java':
      return runJava(input);
    default:
      return {
        results: [],
        passed: 0,
        failed: input.testCases.length,
        totalDurationMs: 0,
        timedOut: false,
        compileError: `unsupported language: ${input.language as string}`,
      };
  }
}
