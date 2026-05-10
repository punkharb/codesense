import { Card } from '@/components/ui/card';

const BADGES: Record<string, { title: string; description: string }> = {
  first_solve: { title: 'First solve', description: 'Pass any problem with score ≥ 70' },
  streak_7: { title: 'Week streak', description: '7 consecutive solving days' },
  streak_30: { title: 'Month streak', description: '30 consecutive solving days' },
  all_easy: { title: 'Easy sweep', description: 'All curated easy problems' },
  all_medium: { title: 'Medium sweep', description: 'All curated medium problems' },
  polyglot_3: { title: 'Polyglot', description: '3 different languages' },
};

export function BadgeGrid({ earned }: { earned: { code: string; earnedAt: string }[] }) {
  const earnedSet = new Set(earned.map((e) => e.code));
  const codes = Object.keys(BADGES);
  return (
    <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
      {codes.map((code) => {
        const meta = BADGES[code];
        if (!meta) return null;
        const got = earnedSet.has(code);
        return (
          <Card
            key={code}
            className={
              'p-3 border-border ' +
              (got ? 'bg-accent/10 border-accent/30' : 'bg-card opacity-60 grayscale')
            }
          >
            <div className="text-sm font-semibold tracking-tight">{meta.title}</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mt-0.5">
              {got ? 'earned' : 'locked'}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
              {meta.description}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
