import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export function BattleTimer({
  startedAt,
  budgetMs,
  submittedAt,
  label,
}: {
  startedAt: string | null;
  budgetMs: number;
  submittedAt: string | null;
  label?: string;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (submittedAt || !startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt, submittedAt]);

  if (!startedAt) {
    return <div className="font-mono text-sm text-muted-foreground">—</div>;
  }

  const elapsed = submittedAt
    ? new Date(submittedAt).getTime() - new Date(startedAt).getTime()
    : now - new Date(startedAt).getTime();
  const remaining = Math.max(0, budgetMs - elapsed);
  const expired = remaining === 0 && !submittedAt;
  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);

  return (
    <div className="space-y-1">
      {label && (
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
          {label}
        </div>
      )}
      <div
        className={cn(
          'font-mono text-2xl tabular-nums',
          submittedAt
            ? 'text-emerald-400'
            : expired
              ? 'text-destructive'
              : remaining < 60_000
                ? 'text-accent animate-pulse'
                : 'text-foreground',
        )}
      >
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </div>
      {submittedAt && (
        <div className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
          submitted
        </div>
      )}
      {expired && (
        <div className="text-[10px] font-mono text-destructive uppercase tracking-wider">
          time up
        </div>
      )}
    </div>
  );
}
