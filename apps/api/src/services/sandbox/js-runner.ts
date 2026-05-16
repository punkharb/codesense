import vm from 'node:vm';
import { transform } from 'esbuild';
import type { RunResults, TestCase, TestResult } from '@codesense/shared';
import { PER_CASE_TIMEOUT_MS, deepEqual, truncate } from './common.js';

interface RunInput {
  code: string;
  language: 'typescript' | 'javascript';
  functionName: string;
  testCases: TestCase[];
}

export async function runJsLike(input: RunInput): Promise<RunResults> {
  const start = Date.now();

  let compiled: string;
  try {
    if (input.language === 'typescript') {
      const out = await transform(input.code, {
        loader: 'ts',
        target: 'es2022',
        format: 'cjs',
        platform: 'neutral',
      });
      compiled = out.code;
    } else {
      compiled = input.code;
    }
  } catch (err) {
    return {
      results: [],
      passed: 0,
      failed: input.testCases.length,
      totalDurationMs: Date.now() - start,
      timedOut: false,
      compileError: err instanceof Error ? err.message : String(err),
    };
  }

  const sandbox = createSandbox();
  const context = vm.createContext(sandbox);

  try {
    new vm.Script(compiled).runInContext(context, { timeout: PER_CASE_TIMEOUT_MS });
  } catch (err) {
    return {
      results: [],
      passed: 0,
      failed: input.testCases.length,
      totalDurationMs: Date.now() - start,
      timedOut: false,
      compileError: `module load failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const fn =
    sandbox.module.exports[input.functionName] ??
    (sandbox as Record<string, unknown>)[input.functionName];
  if (typeof fn !== 'function') {
    return {
      results: [],
      passed: 0,
      failed: input.testCases.length,
      totalDurationMs: Date.now() - start,
      timedOut: false,
      compileError: `function "${input.functionName}" not found in user code`,
    };
  }

  const results: TestResult[] = [];
  let passed = 0;
  let failed = 0;
  let anyTimedOut = false;

  for (const tc of input.testCases) {
    const tStart = Date.now();
    try {
      const callScript = new vm.Script(
        `globalThis.__lastResult = (${input.functionName}).apply(null, globalThis.__args);`,
      );
      sandbox.__args = tc.input;
      callScript.runInContext(context, { timeout: PER_CASE_TIMEOUT_MS });
      const actual = sandbox.__lastResult;
      const ok = deepEqual(actual, tc.expected);
      results.push({
        testId: tc.id,
        passed: ok,
        durationMs: Date.now() - tStart,
        actual: ok ? undefined : truncate(actual),
        expected: ok ? undefined : truncate(tc.expected),
        hidden: tc.hidden,
      });
      if (ok) passed++;
      else failed++;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const timedOut = /timeout|Script execution timed out/i.test(message);
      if (timedOut) anyTimedOut = true;
      results.push({
        testId: tc.id,
        passed: false,
        durationMs: Date.now() - tStart,
        error: message,
        hidden: tc.hidden,
      });
      failed++;
    }
  }

  return {
    results,
    passed,
    failed,
    totalDurationMs: Date.now() - start,
    timedOut: anyTimedOut,
  };
}

function createSandbox(): Record<string, unknown> & {
  module: { exports: Record<string, unknown> };
  __args?: unknown;
  __lastResult?: unknown;
} {
  const moduleObj = { exports: {} as Record<string, unknown> };
  // Promise / WeakMap / WeakSet / Symbol are intentionally NOT exposed.
  // vm.Script `timeout` only halts SYNC work, so async constructs can outrun
  // the per-test budget (e.g. `Promise.resolve().then(() => while(true){})`).
  // See CLAUDE.md sandbox notes — trust model is single local user, but the
  // attack surface is kept minimal so accidental infinite async work fails
  // cleanly instead of hanging the server.
  const sandbox: Record<string, unknown> = {
    module: moduleObj,
    exports: moduleObj.exports,
    console: {
      log: () => {},
      warn: () => {},
      error: () => {},
      info: () => {},
      debug: () => {},
    },
    Math,
    JSON,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    Error,
    RangeError,
    TypeError,
    SyntaxError,
    ReferenceError,
    Infinity,
    NaN,
    isNaN,
    isFinite,
    parseInt,
    parseFloat,
    encodeURIComponent,
    decodeURIComponent,
  };
  sandbox.globalThis = sandbox;
  return sandbox as Record<string, unknown> & {
    module: { exports: Record<string, unknown> };
    __args?: unknown;
    __lastResult?: unknown;
  };
}
