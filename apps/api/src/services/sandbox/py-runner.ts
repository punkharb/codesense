import { spawn } from 'node:child_process';
import type { RunResults, TestCase, TestResult } from '@codesense/shared';
import { TOTAL_TIMEOUT_MS, deepEqual, truncate } from './common.js';

interface RunInput {
  code: string;
  functionName: string;
  testCases: TestCase[];
}

const PYTHON_BIN = process.env.PYTHON_BIN ?? 'python';

export async function runPython(input: RunInput): Promise<RunResults> {
  const start = Date.now();

  const runnerScript = `
import json, sys, traceback, time

USER_CODE = ${JSON.stringify(input.code)}
FUNCTION_NAME = ${JSON.stringify(input.functionName)}

ns = {}
try:
    exec(compile(USER_CODE, '<user>', 'exec'), ns)
except Exception as e:
    print(json.dumps({"compileError": f"{type(e).__name__}: {e}"}))
    sys.exit(0)

fn = ns.get(FUNCTION_NAME)
if not callable(fn):
    print(json.dumps({"compileError": f"function '{FUNCTION_NAME}' not defined"}))
    sys.exit(0)

tests = json.loads(sys.stdin.read())
out = []
for tc in tests:
    t0 = time.time()
    try:
        result = fn(*tc['input'])
        out.append({"id": tc['id'], "ok": True, "actual": result, "ms": int((time.time()-t0)*1000)})
    except Exception as e:
        out.append({"id": tc['id'], "ok": False, "error": f"{type(e).__name__}: {e}", "ms": int((time.time()-t0)*1000)})

print(json.dumps({"results": out}))
`;

  return runProc(
    PYTHON_BIN,
    ['-c', runnerScript],
    JSON.stringify(input.testCases),
    input.testCases,
    start,
  );
}

async function runProc(
  bin: string,
  args: string[],
  stdin: string,
  testCases: TestCase[],
  start: number,
): Promise<RunResults> {
  return new Promise((resolve) => {
    const child = spawn(bin, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { PATH: process.env.PATH },
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, TOTAL_TIMEOUT_MS);

    child.stdout.on('data', (b) => (stdout += b.toString()));
    child.stderr.on('data', (b) => (stderr += b.toString()));
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve(failAll(testCases, start, `spawn failed: ${err.message}`));
    });
    child.on('close', () => {
      clearTimeout(timer);
      if (timedOut) {
        resolve(failAll(testCases, start, 'process timed out', true));
        return;
      }

      let parsed: {
        compileError?: string;
        results?: Array<{ id: string; ok: boolean; actual?: unknown; error?: string; ms: number }>;
      };
      try {
        parsed = JSON.parse(stdout.trim() || '{}');
      } catch {
        resolve(
          failAll(
            testCases,
            start,
            `invalid runner output: ${stdout.slice(0, 200) || stderr.slice(0, 200)}`,
          ),
        );
        return;
      }

      if (parsed.compileError) {
        resolve({
          results: [],
          passed: 0,
          failed: testCases.length,
          totalDurationMs: Date.now() - start,
          timedOut: false,
          compileError: parsed.compileError,
        });
        return;
      }

      const results: TestResult[] = [];
      let passed = 0;
      let failed = 0;
      const byId = new Map(testCases.map((t) => [t.id, t]));
      for (const r of parsed.results ?? []) {
        const tc = byId.get(r.id);
        if (!tc) continue;
        if (r.ok) {
          const ok = deepEqual(r.actual, tc.expected);
          results.push({
            testId: tc.id,
            passed: ok,
            durationMs: r.ms,
            actual: ok ? undefined : truncate(r.actual),
            expected: ok ? undefined : truncate(tc.expected),
            hidden: tc.hidden,
          });
          if (ok) passed++;
          else failed++;
        } else {
          results.push({
            testId: tc.id,
            passed: false,
            durationMs: r.ms,
            error: r.error ?? 'unknown error',
            hidden: tc.hidden,
          });
          failed++;
        }
      }

      resolve({
        results,
        passed,
        failed,
        totalDurationMs: Date.now() - start,
        timedOut: false,
      });
    });

    child.stdin.write(stdin);
    child.stdin.end();
  });
}

function failAll(testCases: TestCase[], start: number, msg: string, timedOut = false): RunResults {
  return {
    results: testCases.map((t) => ({
      testId: t.id,
      passed: false,
      durationMs: 0,
      error: msg,
      hidden: t.hidden,
    })),
    passed: 0,
    failed: testCases.length,
    totalDurationMs: Date.now() - start,
    timedOut,
    compileError: timedOut ? msg : undefined,
  };
}

export { runProc };
