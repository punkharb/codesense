import { describe, it, expect } from 'vitest';
import { runJsLike } from '../js-runner.js';
import type { TestCase } from '@codesense/shared';

const tc = (id: string, input: unknown[], expected: unknown, hidden = false): TestCase => ({
  id,
  input,
  expected,
  hidden,
});

describe('runJsLike', () => {
  it('runs a passing javascript function and reports all green', async () => {
    const code = `
      function add(a, b) { return a + b; }
      module.exports.add = add;
    `;
    const result = await runJsLike({
      code,
      language: 'javascript',
      functionName: 'add',
      testCases: [tc('t1', [1, 2], 3), tc('t2', [-5, 5], 0), tc('t3', [10, 0], 10, true)],
    });
    expect(result.passed).toBe(3);
    expect(result.failed).toBe(0);
    expect(result.compileError).toBeUndefined();
    expect(result.results).toHaveLength(3);
  });

  it('records failures for incorrect outputs', async () => {
    const code = `
      function add(a, b) { return a - b; }
      module.exports.add = add;
    `;
    const result = await runJsLike({
      code,
      language: 'javascript',
      functionName: 'add',
      testCases: [tc('t1', [1, 2], 3)],
    });
    expect(result.passed).toBe(0);
    expect(result.failed).toBe(1);
    expect(result.results[0]?.passed).toBe(false);
    expect(result.results[0]?.actual).toBe(-1);
    expect(result.results[0]?.expected).toBe(3);
  });

  it('reports compile error on bad TypeScript syntax', async () => {
    const result = await runJsLike({
      code: 'function broken( {{}}',
      language: 'typescript',
      functionName: 'broken',
      testCases: [tc('t1', [], null)],
    });
    expect(result.compileError).toBeTruthy();
    expect(result.passed).toBe(0);
    expect(result.failed).toBe(1);
  });

  it('returns "function not found" error when the export is missing', async () => {
    const result = await runJsLike({
      code: 'function notTheOne() { return 0; } module.exports.notTheOne = notTheOne;',
      language: 'javascript',
      functionName: 'expected',
      testCases: [tc('t1', [], 0)],
    });
    expect(result.compileError).toMatch(/not found/i);
  });

  it('kills runaway loops via per-case timeout', async () => {
    const code = `
      function spin() { while (true) {} }
      module.exports.spin = spin;
    `;
    const result = await runJsLike({
      code,
      language: 'javascript',
      functionName: 'spin',
      testCases: [tc('t1', [], 0)],
    });
    expect(result.timedOut || result.failed === 1).toBe(true);
    expect(result.passed).toBe(0);
  });

  it('strips access to require/process even if user code asks for them', async () => {
    const code = `
      function leak() {
        try { return typeof require + ',' + typeof process; }
        catch (e) { return 'blocked'; }
      }
      module.exports.leak = leak;
    `;
    const result = await runJsLike({
      code,
      language: 'javascript',
      functionName: 'leak',
      testCases: [tc('t1', [], 'undefined,undefined')],
    });
    expect(result.results[0]?.passed).toBe(true);
  });

  it('compiles TypeScript via esbuild', async () => {
    const code = `
      export function double(n: number): number { return n * 2; }
    `;
    const result = await runJsLike({
      code,
      language: 'typescript',
      functionName: 'double',
      testCases: [tc('t1', [21], 42)],
    });
    expect(result.passed).toBe(1);
    expect(result.compileError).toBeUndefined();
  });
});
