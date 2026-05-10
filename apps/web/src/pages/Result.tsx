import { useEffect, useRef } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { useSubmission } from '@/hooks/use-submissions';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { ScoreBadge } from '@/components/ScoreBadge';
import { QualityBars } from '@/components/QualityBars';
import { QualityRadar } from '@/components/QualityRadar';
import { TestResultsList } from '@/components/TestResultsList';
import { CodeEditor } from '@/components/CodeEditor';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { trackEvent } from '@/lib/analytics';
import { ShareCard } from '@/components/ShareCard';

export function Result() {
  const { submissionId } = useParams({ from: '/_app/result/$submissionId' });
  const query = useSubmission(submissionId);
  const tracked = useRef<string | null>(null);

  useEffect(() => {
    const data = query.data;
    if (!data) return;
    if (tracked.current === data.id) return;
    tracked.current = data.id;
    trackEvent('score_seen', { score: data.qualityScore, source: data.problemSource });
  }, [query.data]);

  if (query.isLoading) {
    return (
      <div className="space-y-4 max-w-4xl">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (query.isError) {
    return <ErrorBanner error={query.error} retry={() => query.refetch()} />;
  }

  const sub = query.data;
  if (!sub) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
        <Link to="/dashboard" className="hover:text-foreground">
          dashboard
        </Link>
        <span>/</span>
        <span>{sub.problemSource}</span>
        <span>/</span>
        <span className="text-foreground">{sub.problemTitle}</span>
        <span>/</span>
        <span>result</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-4">
        <Card className="p-4 space-y-3 border-border">
          <div className="flex items-center gap-3">
            <ScoreBadge score={sub.qualityScore} large />
            <div className="flex-1 min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                quality score
              </div>
              <div className="text-xs font-mono">
                <span className="text-emerald-400">{sub.serverResults.passed}</span>
                <span className="text-muted-foreground">
                  {' '}
                  / {sub.serverResults.passed + sub.serverResults.failed} tests
                </span>
              </div>
            </div>
          </div>
          <QualityRadar breakdown={sub.qualityBreakdown} />
          <div className="border-t border-border pt-3">
            <QualityBars breakdown={sub.qualityBreakdown} />
          </div>
        </Card>

        <div className="space-y-4 min-w-0">
          <Card className="p-4 space-y-2 border-border">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <h1 className="text-xl font-semibold tracking-tight">{sub.problemTitle}</h1>
              <div className="text-[10px] font-mono text-muted-foreground">
                {sub.id.slice(0, 8)} · {new Date(sub.createdAt).toLocaleString()}
              </div>
            </div>
            <h2 className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              Feedback
            </h2>
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{sub.feedback}</p>
          </Card>

          {sub.suggestions.length > 0 && (
            <Card className="p-4 space-y-3 border-accent/30 bg-accent/[0.02]">
              <div className="flex items-center gap-2">
                <span className="text-accent text-lg">✦</span>
                <h2 className="text-[10px] uppercase tracking-wider text-accent font-mono">
                  Suggestions ({sub.suggestions.length})
                </h2>
              </div>
              <ul className="space-y-2">
                {sub.suggestions.map((s, i) => (
                  <li
                    key={i}
                    className="flex gap-3 items-start text-sm bg-background/40 border border-border rounded-sm px-3 py-2"
                  >
                    <span className="font-mono text-[10px] text-accent shrink-0 mt-0.5">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="leading-relaxed">{s}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="p-4 space-y-3 border-border">
            <h2 className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              Rubric matches
            </h2>
            <ul className="grid sm:grid-cols-2 gap-2">
              {sub.rubricMatches.map((m) => (
                <li
                  key={m.insightId}
                  className={cn(
                    'border rounded-sm px-3 py-2 flex gap-3 items-start',
                    m.matched ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-border bg-card',
                  )}
                >
                  <span
                    className={cn(
                      'font-mono text-[10px] px-1.5 py-0.5 rounded-sm shrink-0',
                      m.matched
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {m.matched ? 'caught' : 'missed'}
                  </span>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="text-xs">{m.description}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">
                      weight {m.weight}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-4">
        <Card className="p-4 space-y-3 border-border">
          <h2 className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
            Test results
          </h2>
          <TestResultsList results={sub.serverResults} />
        </Card>

        <Card className="p-4 space-y-3 border-border">
          <h2 className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
            Your code · {sub.language}
          </h2>
          <CodeEditor value={sub.code} language={sub.language} height={420} readOnly />
        </Card>
      </div>

      <ShareCard
        title={sub.problemTitle}
        shareUrl={typeof window !== 'undefined' ? `${window.location.origin}/result/${sub.id}` : ''}
        ogUrl={`/api/og/result/${sub.id}`}
      />

      <div className="flex gap-3 pt-2">
        <Link to="/dashboard">
          <Button variant="outline">Back to dashboard</Button>
        </Link>
        <Link
          to="/play/$source/$problemId"
          params={{ source: sub.problemSource, problemId: sub.problemId }}
        >
          <Button variant="outline">Try again</Button>
        </Link>
        <Link to="/history">
          <Button variant="outline">History</Button>
        </Link>
      </div>
    </div>
  );
}
