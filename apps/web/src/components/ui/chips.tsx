import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type PillTone = 'neutral' | 'accent' | 'success' | 'warn' | 'danger' | 'info' | 'ghost';

const PILL_TONES: Record<PillTone, string> = {
  neutral: 'bg-[var(--color-bg-3)] text-[var(--color-fg-2)] border-[var(--color-line-2)]',
  accent:
    'bg-[var(--color-accent-soft)] text-[var(--color-accent-hi)] border-[var(--color-accent)]/40',
  success:
    'bg-[var(--color-success-soft)] text-[var(--color-success)] border-[var(--color-success)]/30',
  warn: 'bg-[var(--color-warn-soft)] text-[var(--color-warn)] border-[var(--color-warn)]/30',
  danger:
    'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-[var(--color-danger)]/30',
  info: 'bg-[var(--color-info-soft)] text-[var(--color-info)] border-[var(--color-info)]/30',
  ghost: 'bg-transparent text-[var(--color-fg-3)] border-[var(--color-line-2)]',
};

export function Pill({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: PillTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 h-6 px-2 rounded-[var(--radius-sm)] border text-[11px] font-medium tracking-wide uppercase',
        PILL_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-1.5 h-5 rounded-[var(--radius-xs)]',
        'text-[11px] font-mono text-[var(--color-fg-3)]',
        'bg-[var(--color-bg-3)] border border-[var(--color-line-2)]',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex items-center justify-center min-w-[20px] h-5 px-1',
        'rounded-[var(--radius-xs)] font-mono text-[11px]',
        'bg-[var(--color-bg-1)] border border-[var(--color-line-2)] text-[var(--color-fg-2)]',
        'shadow-[0_1px_0_0_var(--color-line-1)]',
        className,
      )}
    >
      {children}
    </kbd>
  );
}
