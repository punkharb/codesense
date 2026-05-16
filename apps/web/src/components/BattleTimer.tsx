import { useEffect, useState } from 'react';
import { Pause } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  startedAt: string | null;
  budgetMs: number;
  submittedAt: string | null;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES: Record<string, string> = {
  sm: 'h-6 px-2 text-[11px]',
  md: 'h-7 px-2.5 text-[12px]',
  lg: 'h-9 px-3 text-[14px]',
};

export function BattleTimer({ startedAt, budgetMs, submittedAt, label, size = 'md' }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (submittedAt || !startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt, submittedAt]);

  if (!startedAt) {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 rounded-[var(--radius-md)] border font-mono numeric border-[var(--color-line-2)] bg-[var(--color-bg-2)] text-[var(--color-fg-3)]',
          SIZES[size],
        )}
      >
        {label && (
          <span className="text-[10px] uppercase tracking-[0.16em] opacity-70 font-sans">
            {label}
          </span>
        )}
        <span>—</span>
      </div>
    );
  }

  const elapsed = submittedAt
    ? new Date(submittedAt).getTime() - new Date(startedAt).getTime()
    : now - new Date(startedAt).getTime();
  const remaining = Math.max(0, budgetMs - elapsed);
  const expired = remaining === 0 && !submittedAt;
  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);
  const totalSec = Math.floor(remaining / 1000);

  const danger = !submittedAt && totalSec < 60;
  const warn = !submittedAt && totalSec >= 60 && totalSec < 300;
  const tone = submittedAt
    ? 'success'
    : expired
      ? 'danger'
      : danger
        ? 'danger'
        : warn
          ? 'warn'
          : 'neutral';

  const TONES = {
    neutral: 'border-[var(--color-line-2)] bg-[var(--color-bg-2)] text-[var(--color-fg-1)]',
    warn: 'border-[var(--color-warn)]/50 bg-[var(--color-warn-soft)] text-[var(--color-warn)]',
    danger:
      'border-[var(--color-danger)]/60 bg-[var(--color-danger-soft)] text-[var(--color-danger)]',
    success:
      'border-[var(--color-success)]/50 bg-[var(--color-success-soft)] text-[var(--color-success)]',
  } as const;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-[var(--radius-md)] border font-mono numeric',
        SIZES[size],
        TONES[tone],
        danger && !submittedAt && 'animate-[pulse-dot_900ms_ease-in-out_infinite]',
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        {submittedAt ? (
          <Pause size={10} />
        ) : (
          <span className="relative inline-flex w-1.5 h-1.5">
            <span
              className={cn(
                'absolute inset-0 rounded-full',
                danger
                  ? 'bg-[var(--color-danger)]'
                  : warn
                    ? 'bg-[var(--color-warn)]'
                    : 'bg-[var(--color-success)]',
              )}
              style={{ animation: 'pulse-dot 1.4s ease-in-out infinite' }}
            />
          </span>
        )}
        {label && (
          <span className="text-[10px] uppercase tracking-[0.16em] opacity-70 font-sans truncate max-w-[120px]">
            {label}
          </span>
        )}
      </span>
      <span className="font-medium">
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </span>
    </div>
  );
}
