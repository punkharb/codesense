import type { RunResults } from '@codesense/shared';
import { cn } from '@/lib/utils';

export function TestResultsList({ results }: { results: RunResults }) {
  if (results.compileError) {
    return (
      <div className="border border-destructive/40 bg-destructive/10 rounded-sm p-3 font-mono text-xs whitespace-pre-wrap">
        compile error: {results.compileError}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 text-sm">
        <span className="text-emerald-400 font-mono">{results.passed} passed</span>
        <span className="text-destructive font-mono">{results.failed} failed</span>
        <span className="text-muted-foreground font-mono text-xs">
          {results.totalDurationMs}ms total
        </span>
        {results.timedOut && <span className="text-destructive font-mono text-xs">timed out</span>}
      </div>
      <ul className="space-y-1">
        {results.results.map((r) => (
          <li
            key={r.testId}
            className={cn(
              'flex items-start gap-2 px-3 py-2 border rounded-sm font-mono text-xs',
              r.passed
                ? 'border-emerald-500/30 bg-emerald-500/5'
                : 'border-destructive/30 bg-destructive/5',
            )}
          >
            <span
              className={cn(
                'px-1.5 py-0.5 rounded-sm text-[10px]',
                r.passed
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-destructive/20 text-destructive',
              )}
            >
              {r.passed ? 'pass' : 'fail'}
            </span>
            <div className="flex-1 space-y-1">
              <div>
                <span className="text-foreground">{r.testId}</span>
                {r.hidden && <span className="ml-2 text-muted-foreground">[hidden]</span>}
                <span className="ml-2 text-muted-foreground">{r.durationMs}ms</span>
              </div>
              {r.error && <div className="text-destructive">{r.error}</div>}
              {!r.passed && !r.error && (
                <div className="text-muted-foreground">
                  expected <code className="text-foreground">{JSON.stringify(r.expected)}</code> ·
                  got <code className="text-foreground">{JSON.stringify(r.actual)}</code>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
