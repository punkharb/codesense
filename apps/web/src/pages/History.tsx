import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight, History as HistoryIcon, Search, Target } from 'lucide-react';
import { useHistory } from '@/hooks/use-submissions';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/chips';
import { Segmented } from '@/components/ui/segmented';
import { SectionHeader } from '@/components/ui/section-header';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';

type Tier = 'all' | 'high' | 'mid' | 'low';

export function History() {
  const query = useHistory();
  const [q, setQ] = useState('');
  const [tier, setTier] = useState<Tier>('all');

  const filtered = useMemo(() => {
    const data = query.data ?? [];
    return data.filter((s) => {
      if (q && !s.problemTitle.toLowerCase().includes(q.toLowerCase())) return false;
      if (tier === 'high' && s.qualityScore < 90) return false;
      if (tier === 'mid' && (s.qualityScore < 70 || s.qualityScore >= 90)) return false;
      if (tier === 'low' && s.qualityScore >= 70) return false;
      return true;
    });
  }, [query.data, q, tier]);

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-6">
      <SectionHeader
        eyebrow={
          <>
            <HistoryIcon size={11} /> Archive
          </>
        }
        title="History"
        sub="All submissions in this session. Filter by tier or search by problem."
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[260px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-fg-3)]"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="search title"
            className="w-full h-9 pl-9 pr-3 rounded-[var(--radius-md)] bg-[var(--color-bg-2)] border border-[var(--color-line-2)] text-[13px] text-[var(--color-fg-1)] placeholder:text-[var(--color-fg-4)] focus:border-[var(--color-accent)] focus:outline-none transition-colors"
          />
        </div>
        <Segmented
          value={tier}
          onChange={(v) => setTier(v as Tier)}
          options={[
            { value: 'all', label: 'All' },
            { value: 'high', label: '≥ 90' },
            { value: 'mid', label: '70–89' },
            { value: 'low', label: '< 70' },
          ]}
        />
      </div>

      {query.isLoading && (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      )}

      {query.isError && <ErrorBanner error={query.error} retry={() => query.refetch()} />}

      {query.data && query.data.length === 0 && !query.isLoading && (
        <EmptyState
          title="No submissions yet."
          body="Pick a problem on the dashboard to start."
          action={
            <Link to="/dashboard">
              <Button>Pick a problem</Button>
            </Link>
          }
        />
      )}

      {query.data && query.data.length > 0 && filtered.length === 0 && (
        <EmptyState
          title="No matches"
          body="Loosen filters or clear the search."
          illustration={<Search size={28} className="text-[var(--color-fg-4)]" />}
        />
      )}

      {filtered.length > 0 && (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] overflow-hidden">
          <div className="hidden md:grid grid-cols-[140px_1fr_120px_100px_120px_60px] gap-4 px-4 py-2.5 border-b border-[var(--color-line-1)] text-[10px] uppercase tracking-[0.16em] text-[var(--color-fg-3)] font-mono">
            <span>When</span>
            <span>Run</span>
            <span>Lang</span>
            <span>Tests</span>
            <span className="text-right">Score</span>
            <span></span>
          </div>
          {filtered.map((s, i) => (
            <Link
              key={s.id}
              to="/result/$submissionId"
              params={{ submissionId: s.id }}
              className={cn(
                'grid md:grid-cols-[140px_1fr_120px_100px_120px_60px] grid-cols-[1fr_auto] gap-4 px-4 py-3 items-center hover:bg-[var(--color-bg-3)] transition-colors',
                i !== filtered.length - 1 && 'border-b border-[var(--color-line-1)]',
              )}
            >
              <div className="hidden md:flex items-center gap-2 text-[12px] text-[var(--color-fg-3)] font-mono">
                {timeAgo(s.createdAt)}
              </div>
              <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-2 min-w-0">
                <Pill tone="ghost" className="!h-5 !text-[10px] !px-1.5">
                  <Target size={9} />
                  {s.problemSource}
                </Pill>
                <span className="text-[13px] text-[var(--color-fg-1)] truncate">
                  {s.problemTitle}
                </span>
              </div>
              <div className="hidden md:block text-[12px] text-[var(--color-fg-2)] font-mono">
                {s.language}
              </div>
              <div className="hidden md:block text-[12px] text-[var(--color-fg-3)] font-mono numeric">
                <span className="text-[var(--color-success)]">{s.passed}</span>
                <span>/{s.passed + s.failed}</span>
              </div>
              <div className="flex md:justify-end items-center gap-2">
                <span
                  className={cn(
                    'font-mono numeric text-[14px]',
                    s.qualityScore >= 90
                      ? 'text-[var(--color-accent)]'
                      : s.qualityScore >= 70
                        ? 'text-[var(--color-fg-1)]'
                        : 'text-[var(--color-warn)]',
                  )}
                >
                  {s.qualityScore}
                </span>
              </div>
              <div className="hidden md:flex justify-end text-[var(--color-fg-3)]">
                <ChevronRight size={14} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
