import { Link } from '@tanstack/react-router';
import { useHistory } from '@/hooks/use-submissions';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { ScoreBadge } from '@/components/ScoreBadge';
import { Button } from '@/components/ui/button';

export function History() {
  const query = useHistory();

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">History</h1>
        <p className="text-sm text-muted-foreground">Past submissions in this session.</p>
      </header>

      {query.isLoading && (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      )}

      {query.isError && <ErrorBanner error={query.error} retry={() => query.refetch()} />}

      {query.data && query.data.length === 0 && !query.isLoading && (
        <div className="text-center py-12 space-y-3">
          <p className="text-sm text-muted-foreground">No submissions yet.</p>
          <Link to="/dashboard">
            <Button variant="outline">Pick a problem</Button>
          </Link>
        </div>
      )}

      {query.data && query.data.length > 0 && (
        <div className="border border-border rounded-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              <tr>
                <th className="px-4 py-2 text-left">problem</th>
                <th className="px-4 py-2 text-left">source</th>
                <th className="px-4 py-2 text-left">tests</th>
                <th className="px-4 py-2 text-left">score</th>
                <th className="px-4 py-2 text-left">when</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {query.data.map((s) => (
                <tr key={s.id} className="border-t border-border hover:bg-muted/20">
                  <td className="px-4 py-3">{s.problemTitle}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {s.problemSource}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <span className="text-emerald-400">{s.passed}</span>
                    <span className="text-muted-foreground"> / </span>
                    <span className="text-destructive">{s.failed}</span>
                  </td>
                  <td className="px-4 py-3">
                    <ScoreBadge score={s.qualityScore} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                    {new Date(s.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to="/result/$submissionId"
                      params={{ submissionId: s.id }}
                      className="text-xs font-mono text-accent hover:underline"
                    >
                      view →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
