import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import type { RunResults, TestCase, TestResult } from '@codesense/shared';
import { TOTAL_TIMEOUT_MS, deepEqual, truncate } from './common.js';

interface RunInput {
  code: string;
  functionName: string;
  testCases: TestCase[];
}

const JAVAC_BIN = process.env.JAVAC_BIN ?? 'javac';
const JAVA_BIN = process.env.JAVA_BIN ?? 'java';

const RUNNER_JAVA = `import java.io.*;
import java.lang.reflect.*;
import java.util.*;

public class Runner {
  public static void main(String[] args) throws Exception {
    StringBuilder in = new StringBuilder();
    BufferedReader r = new BufferedReader(new InputStreamReader(System.in));
    String line; while ((line = r.readLine()) != null) in.append(line).append("\\n");
    String input = in.toString().trim();

    Object parsed = Json.parse(input);
    @SuppressWarnings("unchecked")
    java.util.List<Object> tests = (java.util.List<Object>) parsed;

    Method target = findStaticMethod(args[0]);
    if (target == null) {
      System.out.println("{\\"compileError\\":\\"function '" + args[0] + "' not found as a public static method on class Solution\\"}");
      return;
    }

    StringBuilder out = new StringBuilder();
    out.append("{\\"results\\":[");
    boolean first = true;
    for (Object t : tests) {
      @SuppressWarnings("unchecked")
      Map<String,Object> tc = (Map<String,Object>) t;
      String id = (String) tc.get("id");
      @SuppressWarnings("unchecked")
      java.util.List<Object> rawArgs = (java.util.List<Object>) tc.get("input");

      long t0 = System.currentTimeMillis();
      try {
        Object[] callArgs = coerceArgs(target, rawArgs);
        Object res = target.invoke(null, callArgs);
        long ms = System.currentTimeMillis() - t0;
        if (!first) out.append(",");
        first = false;
        out.append("{\\"id\\":").append(Json.stringify(id))
           .append(",\\"ok\\":true,\\"actual\\":").append(Json.stringify(res))
           .append(",\\"ms\\":").append(ms).append("}");
      } catch (Throwable e) {
        long ms = System.currentTimeMillis() - t0;
        Throwable cause = (e instanceof InvocationTargetException && e.getCause() != null) ? e.getCause() : e;
        if (!first) out.append(",");
        first = false;
        out.append("{\\"id\\":").append(Json.stringify(id))
           .append(",\\"ok\\":false,\\"error\\":").append(Json.stringify(cause.getClass().getSimpleName() + ": " + cause.getMessage()))
           .append(",\\"ms\\":").append(ms).append("}");
      }
    }
    out.append("]}");
    System.out.println(out);
  }

  static Method findStaticMethod(String name) {
    try {
      Class<?> cls = Class.forName("Solution");
      for (Method m : cls.getDeclaredMethods()) {
        if (Modifier.isStatic(m.getModifiers()) && m.getName().equals(name)) return m;
      }
    } catch (Throwable ignore) {}
    return null;
  }

  static Object[] coerceArgs(Method m, java.util.List<Object> raw) {
    Class<?>[] types = m.getParameterTypes();
    Object[] out = new Object[types.length];
    for (int i = 0; i < types.length; i++) {
      out[i] = i < raw.size() ? coerce(raw.get(i), types[i]) : null;
    }
    return out;
  }

  @SuppressWarnings({"unchecked","rawtypes"})
  static Object coerce(Object v, Class<?> t) {
    if (v == null) return null;
    if (t == int.class || t == Integer.class) return ((Number) v).intValue();
    if (t == long.class || t == Long.class) return ((Number) v).longValue();
    if (t == double.class || t == Double.class) return ((Number) v).doubleValue();
    if (t == float.class || t == Float.class) return ((Number) v).floatValue();
    if (t == boolean.class || t == Boolean.class) return v;
    if (t == String.class) return v.toString();
    if (t.isArray()) {
      java.util.List src = (java.util.List) v;
      Class<?> ct = t.getComponentType();
      Object arr = java.lang.reflect.Array.newInstance(ct, src.size());
      for (int i = 0; i < src.size(); i++) java.lang.reflect.Array.set(arr, i, coerce(src.get(i), ct));
      return arr;
    }
    if (java.util.List.class.isAssignableFrom(t)) {
      java.util.List src = (java.util.List) v;
      java.util.List dst = new java.util.ArrayList();
      for (Object x : src) dst.add(x);
      return dst;
    }
    return v;
  }

  static class Json {
    int p = 0; String s;
    Json(String s) { this.s = s; }

    static Object parse(String s) {
      Json j = new Json(s.trim()); return j.value();
    }

    Object value() {
      skip();
      char c = s.charAt(p);
      if (c == '{') return obj();
      if (c == '[') return arr();
      if (c == '"') return str();
      if (c == 't' || c == 'f') return bool();
      if (c == 'n') { p += 4; return null; }
      return num();
    }
    void skip() { while (p < s.length() && Character.isWhitespace(s.charAt(p))) p++; }
    Map<String,Object> obj() {
      Map<String,Object> m = new LinkedHashMap<>(); p++;
      skip(); if (s.charAt(p) == '}') { p++; return m; }
      while (true) {
        skip(); String k = str(); skip(); p++; // skip :
        skip(); Object v = value(); m.put(k, v);
        skip(); char c = s.charAt(p++); if (c == '}') return m;
      }
    }
    java.util.List<Object> arr() {
      java.util.List<Object> a = new ArrayList<>(); p++;
      skip(); if (s.charAt(p) == ']') { p++; return a; }
      while (true) {
        skip(); a.add(value()); skip();
        char c = s.charAt(p++); if (c == ']') return a;
      }
    }
    String str() {
      StringBuilder b = new StringBuilder(); p++;
      while (s.charAt(p) != '"') {
        char c = s.charAt(p++);
        if (c == '\\\\') {
          char e = s.charAt(p++);
          if (e == 'n') b.append('\\n'); else if (e == 't') b.append('\\t'); else if (e == 'r') b.append('\\r'); else if (e == 'u') { String h = s.substring(p, p+4); p += 4; b.append((char) Integer.parseInt(h, 16)); } else b.append(e);
        } else b.append(c);
      }
      p++;
      return b.toString();
    }
    Object num() {
      int s0 = p;
      while (p < s.length() && "-0123456789.eE+".indexOf(s.charAt(p)) >= 0) p++;
      String n = s.substring(s0, p);
      if (n.contains(".") || n.contains("e") || n.contains("E")) return Double.parseDouble(n);
      try { return Integer.parseInt(n); } catch (Exception e) { return Long.parseLong(n); }
    }
    Boolean bool() {
      if (s.charAt(p) == 't') { p += 4; return true; }
      p += 5; return false;
    }

    static String stringify(Object o) {
      if (o == null) return "null";
      if (o instanceof Boolean || o instanceof Number) return o.toString();
      if (o instanceof String) return "\\"" + ((String)o).replace("\\\\","\\\\\\\\").replace("\\"","\\\\\\"").replace("\\n","\\\\n").replace("\\r","\\\\r").replace("\\t","\\\\t") + "\\"";
      if (o.getClass().isArray()) {
        StringBuilder b = new StringBuilder("[");
        int len = java.lang.reflect.Array.getLength(o);
        for (int i = 0; i < len; i++) { if (i > 0) b.append(","); b.append(stringify(java.lang.reflect.Array.get(o, i))); }
        return b.append("]").toString();
      }
      if (o instanceof java.util.List) {
        StringBuilder b = new StringBuilder("[");
        java.util.List l = (java.util.List) o;
        for (int i = 0; i < l.size(); i++) { if (i > 0) b.append(","); b.append(stringify(l.get(i))); }
        return b.append("]").toString();
      }
      if (o instanceof java.util.Map) {
        StringBuilder b = new StringBuilder("{");
        boolean first = true;
        for (Object e : ((java.util.Map<?,?>) o).entrySet()) {
          java.util.Map.Entry en = (java.util.Map.Entry) e;
          if (!first) b.append(","); first = false;
          b.append(stringify(en.getKey().toString())).append(":").append(stringify(en.getValue()));
        }
        return b.append("}").toString();
      }
      return stringify(o.toString());
    }
  }
}
`;

export async function runJava(input: RunInput): Promise<RunResults> {
  const start = Date.now();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codesense-java-'));
  try {
    let userCode = input.code;
    if (!/\bclass\s+Solution\b/.test(userCode)) {
      return failAll(input.testCases, start, 'Java solution must declare `public class Solution`');
    }
    userCode = userCode.replace(/^\s*public\s+class\s+Solution/m, 'public class Solution');

    fs.writeFileSync(path.join(dir, 'Solution.java'), userCode);
    fs.writeFileSync(path.join(dir, 'Runner.java'), RUNNER_JAVA);

    const compile = await runProc(JAVAC_BIN, ['Solution.java', 'Runner.java'], '', dir);
    if (compile.code !== 0) {
      return {
        results: [],
        passed: 0,
        failed: input.testCases.length,
        totalDurationMs: Date.now() - start,
        timedOut: false,
        compileError: `javac error: ${compile.stderr.slice(0, 1000) || compile.stdout.slice(0, 1000)}`,
      };
    }

    const stdin = JSON.stringify(input.testCases);
    const run = await runProc(JAVA_BIN, ['-cp', dir, 'Runner', input.functionName], stdin, dir);
    if (run.timedOut) {
      return {
        results: input.testCases.map((t) => ({
          testId: t.id,
          passed: false,
          durationMs: 0,
          error: 'process timed out',
          hidden: t.hidden,
        })),
        passed: 0,
        failed: input.testCases.length,
        totalDurationMs: Date.now() - start,
        timedOut: true,
      };
    }
    if (run.code !== 0 && !run.stdout.includes('"results"')) {
      return {
        results: [],
        passed: 0,
        failed: input.testCases.length,
        totalDurationMs: Date.now() - start,
        timedOut: false,
        compileError: `runner crashed: ${run.stderr.slice(0, 1000) || run.stdout.slice(0, 1000)}`,
      };
    }

    let parsed: {
      compileError?: string;
      results?: Array<{ id: string; ok: boolean; actual?: unknown; error?: string; ms: number }>;
    };
    try {
      parsed = JSON.parse(run.stdout.trim());
    } catch {
      return {
        results: [],
        passed: 0,
        failed: input.testCases.length,
        totalDurationMs: Date.now() - start,
        timedOut: false,
        compileError: `invalid runner output: ${run.stdout.slice(0, 200)}`,
      };
    }

    if (parsed.compileError) {
      return {
        results: [],
        passed: 0,
        failed: input.testCases.length,
        totalDurationMs: Date.now() - start,
        timedOut: false,
        compileError: parsed.compileError,
      };
    }

    const results: TestResult[] = [];
    let passed = 0;
    let failed = 0;
    const byId = new Map(input.testCases.map((t) => [t.id, t]));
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

    return {
      results,
      passed,
      failed,
      totalDurationMs: Date.now() - start,
      timedOut: false,
    };
  } finally {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // best effort cleanup
    }
  }
}

interface ProcResult {
  code: number;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

function runProc(bin: string, args: string[], stdin: string, cwd: string): Promise<ProcResult> {
  return new Promise((resolve) => {
    const child = spawn(bin, args, {
      cwd,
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
      resolve({ code: -1, stdout, stderr: `${stderr}\n${err.message}`, timedOut });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? -1, stdout, stderr, timedOut });
    });
    if (stdin) child.stdin.write(stdin);
    child.stdin.end();
  });
}

function failAll(testCases: TestCase[], start: number, msg: string): RunResults {
  return {
    results: [],
    passed: 0,
    failed: testCases.length,
    totalDurationMs: Date.now() - start,
    timedOut: false,
    compileError: msg,
  };
}
