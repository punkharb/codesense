import { Card } from '@/components/ui/card';

export function StreakWidget({
  current,
  best,
  totalSolveDays,
}: {
  current: number;
  best: number;
  totalSolveDays: number;
}) {
  return (
    <Card className="p-4 border-border grid grid-cols-3 gap-3">
      <Stat label="streak" value={current} accent />
      <Stat label="best" value={best} />
      <Stat label="solve days" value={totalSolveDays} />
    </Card>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="space-y-1">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
        {label}
      </div>
      <div
        className={
          'text-2xl font-mono tabular-nums ' + (accent ? 'text-accent' : 'text-foreground')
        }
      >
        {value}
      </div>
    </div>
  );
}
