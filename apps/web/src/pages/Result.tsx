import { useEffect, useRef } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronRight,
  Code as CodeIcon,
  History,
  Layers,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useSubmission } from '@/hooks/use-submissions';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { TestResultsList } from '@/components/TestResultsList';
import { CodeEditor } from '@/components/CodeEditor';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/chips';
import { ScoreBar, ScoreRing } from '@/components/ui/score';
import { SectionHeader } from '@/components/ui/section-header';
import { ShareCard } from '@/components/ShareCard';
import { cn } from '@/lib/utils';
import { trackEvent } from '@/lib/analytics';
import type { ReactNode } from 'react';

const DIM_MAX = {
  correctness: 50,
  complexity: 15,
  readability: 10,
  edgeCases: 15,
  idiomatic: 10,
};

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
  if (query.isError) return <ErrorBanner error={query.error} retry={() => query.refetch()} />;

  const sub = query.data;
  if (!sub) return null;

  const total = sub.qualityScore;
  const passed = sub.serverResults.passed;
  const totalTests = sub.serverResults.passed + sub.serverResults.failed;
  const allPass = passed === totalTests && totalTests > 0;

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-8">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-[12px] font-mono text-[var(--color-fg-3)]">
          <Link to="/dashboard" className="hover:text-[var(--color-fg-1)]">
            dashboard
          </Link>
          <ChevronRight size={11} />
          <span>{sub.problemSource}</span>
          <ChevronRight size={11} />
          <span className="text-[var(--color-fg-1)]">result</span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/play/$source/$problemId"
            params={{ source: sub.problemSource, problemId: sub.problemId }}
          >
            <Button variant="outline" size="sm">
              <RotateCcw size={13} />
              Try again
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button size="sm">
              Next problem
              <ArrowRight size={13} />
            </Button>
          </Link>
        </div>
      </div>

      {/* Hero */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-7 flex flex-col md:flex-row items-start md:items-center gap-7">
        <ScoreRing value={total} max={100} size={148} label="out of 100" />
        <div className="flex-1 flex flex-col gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Pill tone={allPass ? 'success' : 'warn'}>
              {allPass ? <Check size={11} /> : <AlertTriangle size={11} />}
              {allPass ? 'All tests pass' : `${passed}/${totalTests} tests`}
            </Pill>
            <Pill tone="ghost">JUDGE · solo</Pill>
            <Pill tone="ghost">{sub.language}</Pill>
          </div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[var(--color-fg-1)]">
            {sub.problemTitle}
          </h1>
          <p className="text-[13.5px] text-[var(--color-fg-2)] max-w-[60ch] whitespace-pre-wrap leading-[1.6]">
            {sub.feedback}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 pt-2 text-[12px] font-mono text-[var(--color-fg-3)]">
            <span>id {sub.id.slice(0, 8)}</span>
            <span>{new Date(sub.createdAt).toLocaleString()}</span>
            <span>{Math.round(sub.durationMs / 1000)}s</span>
          </div>
        </div>
      </div>

      {/* Score breakdown + suggestions */}
      <div className="grid lg:grid-cols-[1fr_360px] gap-5">
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-6 flex flex-col gap-5">
          <SectionHeader
            eyebrow={
              <>
                <Layers size={11} /> Five dimensions
              </>
            }
            title="Score breakdown"
          />
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
            <ScoreBar
              label="Correctness"
              value={sub.qualityBreakdown.correctness}
              max={DIM_MAX.correctness}
              delay={150}
            />
            <ScoreBar
              label="Complexity"
              value={sub.qualityBreakdown.complexity}
              max={DIM_MAX.complexity}
              delay={250}
            />
            <ScoreBar
              label="Readability"
              value={sub.qualityBreakdown.readability}
              max={DIM_MAX.readability}
              delay={350}
            />
            <ScoreBar
              label="Edge cases"
              value={sub.qualityBreakdown.edgeCases}
              max={DIM_MAX.edgeCases}
              delay={450}
            />
            <ScoreBar
              label="Idiomatic"
              value={sub.qualityBreakdown.idiomatic}
              max={DIM_MAX.idiomatic}
              delay={550}
            />
          </div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-6 flex flex-col gap-4">
          <SectionHeader
            eyebrow={
              <>
                <Sparkles size={11} /> Judge feedback
              </>
            }
            title={sub.suggestions.length > 0 ? 'What to fix' : 'Notes'}
          />
          {sub.suggestions.length > 0 ? (
            <ul className="flex flex-col gap-3 text-[13px]">
              {sub.suggestions.map((s, i) => (
                <FeedbackItem key={i} tone="warn">
                  {s}
                </FeedbackItem>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-[var(--color-fg-3)]">
              No specific suggestions — run is clean.
            </p>
          )}
        </div>
      </div>

      {/* Rubric matches */}
      {sub.rubricMatches.length > 0 && (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-6 flex flex-col gap-4">
          <SectionHeader
            eyebrow={
              <>
                <Layers size={11} /> Rubric
              </>
            }
            title="Insights matched"
          />
          <ul className="grid sm:grid-cols-2 gap-2">
            {sub.rubricMatches.map((m) => (
              <li
                key={m.insightId}
                className={cn(
                  'rounded-[var(--radius-sm)] border px-3 py-2 flex gap-3 items-start',
                  m.matched
                    ? 'border-[var(--color-success)]/40 bg-[var(--color-success-soft)]'
                    : 'border-[var(--color-line-2)] bg-[var(--color-bg-1)]',
                )}
              >
                <span
                  className={cn(
                    'font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-[var(--radius-xs)] shrink-0',
                    m.matched
                      ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                      : 'bg-[var(--color-bg-3)] text-[var(--color-fg-3)]',
                  )}
                >
                  {m.matched ? 'caught' : 'missed'}
                </span>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="text-[12.5px] text-[var(--color-fg-2)]">{m.description}</div>
                  <div className="text-[10px] font-mono text-[var(--color-fg-3)]">
                    weight {m.weight}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tests + code */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-5">
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-5 flex flex-col gap-3">
          <div className="text-[11px] uppercase tracking-[0.16em] font-mono text-[var(--color-fg-3)]">
            Test results
          </div>
          <TestResultsList results={sub.serverResults} />
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="text-[11px] uppercase tracking-[0.16em] font-mono text-[var(--color-fg-3)] inline-flex items-center gap-2">
              <CodeIcon size={11} />
              Your code · {sub.language}
            </div>
          </div>
          <CodeEditor value={sub.code} language={sub.language} height={420} readOnly />
        </div>
      </div>

      <ShareCard
        title={sub.problemTitle}
        shareUrl={typeof window !== 'undefined' ? `${window.location.origin}/result/${sub.id}` : ''}
        ogUrl={`/api/og/result/${sub.id}`}
      />

      {/* Footer actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link to="/history">
          <Button variant="ghost" size="sm">
            <History size={13} />
            View in history
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          <Link to="/dashboard">
            <Button variant="outline" size="sm">
              Dashboard
            </Button>
          </Link>
          <Link
            to="/play/$source/$problemId"
            params={{ source: sub.problemSource, problemId: sub.problemId }}
          >
            <Button size="sm">
              Try again
              <ArrowRight size={13} />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function FeedbackItem({
  tone = 'warn',
  children,
}: {
  tone?: 'warn' | 'success' | 'danger';
  children: ReactNode;
}) {
  const tones = {
    warn: {
      bg: 'var(--color-warn-soft)',
      fg: 'var(--color-warn)',
      icon: <AlertTriangle size={12} />,
    },
    success: {
      bg: 'var(--color-success-soft)',
      fg: 'var(--color-success)',
      icon: <Check size={12} />,
    },
    danger: {
      bg: 'var(--color-danger-soft)',
      fg: 'var(--color-danger)',
      icon: <AlertTriangle size={12} />,
    },
  }[tone];
  return (
    <li className="flex gap-3">
      <span
        className="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-[var(--radius-xs)] shrink-0"
        style={{ background: tones.bg, color: tones.fg }}
      >
        {tones.icon}
      </span>
      <span className="text-[var(--color-fg-2)] leading-[1.55]">{children}</span>
    </li>
  );
}
