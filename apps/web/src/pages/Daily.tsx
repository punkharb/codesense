import { Link } from '@tanstack/react-router';
import { useDailyToday } from '@/hooks/use-daily';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DifficultyBadge } from '@/components/DifficultyBadge';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';

export function Daily() {
  const daily = useDailyToday();

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
          daily problem
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">
          {daily.data ? daily.data.title : 'Today’s challenge'}
        </h1>
        <p className="text-sm text-muted-foreground">
          One problem per day. Solving with score ≥ 70 keeps your streak alive.
        </p>
      </header>

      {daily.isLoading && <Skeleton className="h-24 w-full" />}
      {daily.isError && <ErrorBanner error={daily.error} retry={() => daily.refetch()} />}
      {daily.data && (
        <Card className="p-5 border-border space-y-4">
          <div className="flex items-center gap-3">
            <DifficultyBadge value={daily.data.difficulty} />
            <span className="font-mono text-xs text-muted-foreground">{daily.data.date}</span>
          </div>
          <p className="text-sm">
            Today’s pick is <span className="font-medium text-foreground">{daily.data.title}</span>.
            Solve it in any language — language picker is on the play page.
          </p>
          <Link
            to="/play/$source/$problemId"
            params={{ source: daily.data.problemSource, problemId: daily.data.problemId }}
          >
            <Button>Open today’s problem</Button>
          </Link>
        </Card>
      )}

      <Card className="p-5 border-border space-y-2">
        <h2 className="text-sm font-semibold tracking-tight">How streaks work</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          A streak day = at least one submission with quality score ≥ 70 in that UTC day. Skip a day
          and your current streak resets to 0. Best streak ever is preserved.
        </p>
      </Card>
    </div>
  );
}
