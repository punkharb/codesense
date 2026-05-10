import type { QualityBreakdown } from '@codesense/shared';
import { cn } from '@/lib/utils';
import { Tooltip } from './Tooltip';

const LABELS: Record<keyof QualityBreakdown, string> = {
  correctness: 'Correctness',
  complexity: 'Complexity',
  readability: 'Readability',
  edgeCases: 'Edge Cases',
  idiomatic: 'Idiomatic',
};

const TIPS: Record<keyof QualityBreakdown, string> = {
  correctness: 'Pass/fail ratio across all server-run tests including hidden ones. Weight 50%.',
  complexity: 'How appropriate the time/space complexity is for the input size. Weight 15%.',
  readability:
    'Naming, structure, control-flow clarity. Long lines and dead branches cost. Weight 10%.',
  edgeCases:
    'Empty, null, single-element, boundary, overflow handling. Hidden tests live here. Weight 15%.',
  idiomatic:
    'Language-appropriate patterns. No `var`, no leftover `console.log`, prefer Map/Set when fitting. Weight 10%.',
};

const ORDER: (keyof QualityBreakdown)[] = [
  'correctness',
  'complexity',
  'readability',
  'edgeCases',
  'idiomatic',
];

export function QualityBars({ breakdown }: { breakdown: QualityBreakdown }) {
  return (
    <div className="space-y-2">
      {ORDER.map((key) => {
        const value = breakdown[key];
        return (
          <div key={key} className="space-y-1">
            <div className="flex items-baseline justify-between text-xs font-mono">
              <Tooltip content={TIPS[key]}>
                <span className="text-muted-foreground uppercase tracking-wider cursor-help underline decoration-dotted decoration-muted-foreground/40 underline-offset-2">
                  {LABELS[key]}
                </span>
              </Tooltip>
              <span className="tabular-nums">{value}</span>
            </div>
            <div className="h-1.5 bg-muted rounded-sm overflow-hidden">
              <div
                className={cn(
                  'h-full transition-all',
                  value >= 80 ? 'bg-emerald-400' : value >= 50 ? 'bg-accent' : 'bg-destructive',
                )}
                style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
