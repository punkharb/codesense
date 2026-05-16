import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  ArrowRight,
  Code,
  History,
  Home,
  Layers,
  Search,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { Kbd } from '@/components/ui/chips';
import { useCurated } from '@/hooks/use-problems';
import { useHistory } from '@/hooks/use-submissions';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface Item {
  id: string;
  label: string;
  hint: string;
  icon: ReactNode;
  onSelect: () => void;
}

export function CommandBar({ open, onClose }: Props) {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const curated = useCurated();
  const history = useHistory();

  useEffect(() => {
    if (open) setQ('');
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const base: Item[] = [
      {
        id: 'home',
        label: 'Dashboard',
        hint: 'Recent + modes',
        icon: <Home size={14} />,
        onSelect: () => navigate({ to: '/dashboard' }),
      },
      {
        id: 'daily',
        label: 'Daily challenge',
        hint: "Today's drop",
        icon: <Target size={14} />,
        onSelect: () => navigate({ to: '/daily' }),
      },
      {
        id: 'leaderboard',
        label: 'Leaderboard',
        hint: 'Top solvers',
        icon: <Trophy size={14} />,
        onSelect: () => navigate({ to: '/leaderboard' }),
      },
      {
        id: 'history',
        label: 'History',
        hint: 'All runs + battles',
        icon: <History size={14} />,
        onSelect: () => navigate({ to: '/history' }),
      },
    ];

    const recent: Item[] = (history.data ?? []).slice(0, 3).map((s) => ({
      id: `r-${s.id}`,
      label: s.problemTitle,
      hint: `Score ${s.qualityScore} · ${s.language}`,
      icon: <Layers size={14} />,
      onSelect: () =>
        navigate({ to: '/result/$submissionId', params: { submissionId: s.id } }),
    }));

    const problems: Item[] = (curated.data ?? []).slice(0, 6).map((p) => ({
      id: `c-${p.id}`,
      label: p.title,
      hint: `${p.difficulty} · curated`,
      icon: <Code size={14} />,
      onSelect: () =>
        navigate({
          to: '/play/$source/$problemId',
          params: { source: 'curated', problemId: p.id },
        }),
    }));

    return [...base, ...recent, ...problems];
  }, [navigate, curated.data, history.data]);

  const filtered = items.filter(
    (i) =>
      !q ||
      i.label.toLowerCase().includes(q.toLowerCase()) ||
      i.hint.toLowerCase().includes(q.toLowerCase()),
  );

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--color-bg-0)]/70 backdrop-blur-[2px] flex items-start justify-center pt-[18vh]"
      onClick={onClose}
    >
      <div
        className="w-[560px] max-w-[92vw] rounded-[var(--radius-lg)] border border-[var(--color-line-3)] bg-[var(--color-bg-2)] overflow-hidden shadow-[var(--shadow-pop)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 h-12 border-b border-[var(--color-line-2)]">
          <Search size={14} className="text-[var(--color-fg-3)]" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to a screen, problem, or action…"
            className="flex-1 bg-transparent border-0 outline-none text-[14px] text-[var(--color-fg-1)] placeholder:text-[var(--color-fg-4)]"
          />
          <Kbd>esc</Kbd>
        </div>
        <div className="max-h-[400px] overflow-y-auto p-1.5">
          {filtered.length === 0 && (
            <div className="px-4 py-6 text-center text-[12px] text-[var(--color-fg-3)]">
              <Sparkles size={14} className="inline mr-1.5 -mt-0.5" />
              No matches.
            </div>
          )}
          {filtered.map((it, i) => (
            <button
              key={it.id}
              onClick={() => {
                it.onSelect();
                onClose();
              }}
              className={cn(
                'w-full flex items-center gap-3 h-10 px-3 rounded-[var(--radius-sm)] text-[13px]',
                'text-[var(--color-fg-2)] hover:bg-[var(--color-bg-3)] hover:text-[var(--color-fg-1)] transition-colors',
                i === 0 && 'bg-[var(--color-bg-3)] text-[var(--color-fg-1)]',
              )}
            >
              <span className="text-[var(--color-fg-3)]">{it.icon}</span>
              <span className="flex-1 text-left truncate">{it.label}</span>
              <span className="text-[11px] font-mono text-[var(--color-fg-4)] truncate max-w-[180px]">
                {it.hint}
              </span>
              <ArrowRight size={12} className="text-[var(--color-fg-4)]" />
            </button>
          ))}
        </div>
        <div className="border-t border-[var(--color-line-2)] px-3 h-9 flex items-center justify-between text-[11px] font-mono text-[var(--color-fg-3)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>↵</Kbd> open
            </span>
          </div>
          <span>codebattle · ⌘K</span>
        </div>
      </div>
    </div>
  );
}

function CodebattleLogo({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none">
      <path d="M4 4 L4 20 L12 12 Z" fill="currentColor" />
      <path d="M20 4 L20 20 L12 12 Z" fill="currentColor" opacity="0.5" />
    </svg>
  );
}

export { CodebattleLogo };
