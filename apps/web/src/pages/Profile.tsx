import { Link, useParams } from '@tanstack/react-router';
import { useProfile } from '@/hooks/use-profile';
import { ScoreBadge } from '@/components/ScoreBadge';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { StreakWidget } from '@/components/StreakWidget';
import { BadgeGrid } from '@/components/BadgeGrid';
import { Card } from '@/components/ui/card';

export function Profile() {
  const { slug } = useParams({ from: '/_app/u/$slug' });
  const profile = useProfile(slug);

  if (profile.isLoading) {
    return (
      <div className="space-y-4 max-w-3xl">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  if (profile.isError) {
    return <ErrorBanner error={profile.error} retry={() => profile.refetch()} />;
  }
  const data = profile.data;
  if (!data) return null;
  const { user, stats, achievements, recent } = data;

  return (
    <div className="space-y-6 max-w-4xl">
      <header className="space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
          profile · @{user.slug}
        </div>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{user.displayName}</h1>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="border border-border px-2 py-1 rounded-sm">ELO {user.eloRating}</span>
            <span className="border border-border px-2 py-1 rounded-sm">peak {user.peakElo}</span>
            <span
              className={
                'border px-2 py-1 rounded-sm ' +
                (user.plan === 'pro'
                  ? 'border-accent text-accent'
                  : 'border-border text-muted-foreground')
              }
            >
              {user.plan}
            </span>
          </div>
        </div>
      </header>

      <StreakWidget
        current={stats.streak.current}
        best={stats.streak.best}
        totalSolveDays={stats.streak.totalSolveDays}
      />

      <section className="grid sm:grid-cols-3 gap-3">
        <Stat label="submissions" value={stats.totalSubmissions} />
        <Stat label="avg score" value={stats.avgScore} />
        <Stat label="achievements" value={achievements.length} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold tracking-tight">Achievements</h2>
        <BadgeGrid earned={achievements} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold tracking-tight">Recent solves</h2>
        {recent.length === 0 ? (
          <Card className="p-4 text-sm text-muted-foreground border-border">Nothing yet.</Card>
        ) : (
          <ul className="space-y-2">
            {recent.map((r) => (
              <li key={r.id}>
                <Link
                  to="/play/$source/$problemId"
                  params={{ source: r.problemSource, problemId: r.problemId }}
                  className="flex items-center gap-3 px-3 py-2 border border-border bg-card hover:border-accent/40 rounded-sm transition-colors group"
                >
                  <ScoreBadge score={r.qualityScore} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate group-hover:text-accent transition-colors">
                      {r.problemTitle}
                    </div>
                    <div className="text-[10px] font-mono text-muted-foreground">
                      {r.language} · {new Date(r.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-4 border-border space-y-1">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
        {label}
      </div>
      <div className="text-2xl font-mono tabular-nums">{value}</div>
    </Card>
  );
}
