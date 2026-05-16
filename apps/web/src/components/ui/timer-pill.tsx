import { Pause } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  secondsLeft: number;
  label?: string;
  running?: boolean;
  paused?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES: Record<string, string> = {
  sm: 'h-6 px-2 text-[11px]',
  md: 'h-7 px-2.5 text-[12px]',
  lg: 'h-9 px-3 text-[14px]',
};

const TONES = {
  neutral: 'border-[var(--color-line-2)] bg-[var(--color-bg-2)] text-[var(--color-fg-1)]',
  warn: 'border-[var(--color-warn)]/50 bg-[var(--color-warn-soft)] text-[var(--color-warn)]',
  danger:
    'border-[var(--color-danger)]/60 bg-[var(--color-danger-soft)] text-[var(--color-danger)]',
};

const fmt = (s: number) => {
  const m = Math.floor(Math.max(0, s) / 60);
  const ss = String(Math.max(0, s) % 60).padStart(2, '0');
  return `${String(m).padStart(2, '0')}:${ss}`;
};

export function TimerPill({
  secondsLeft,
  label,
  running = true,
  paused = false,
  size = 'md',
  className,
}: Props) {
  const danger = secondsLeft < 60;
  const warn = secondsLeft >= 60 && secondsLeft < 300;
  const tone: keyof typeof TONES = danger ? 'danger' : warn ? 'warn' : 'neutral';
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-[var(--radius-md)] border font-mono numeric',
        SIZES[size],
        TONES[tone],
        danger && running && 'animate-[pulse-dot_900ms_ease-in-out_infinite]',
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        {paused ? (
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
              style={{ animation: running ? 'pulse-dot 1.4s ease-in-out infinite' : 'none' }}
            />
          </span>
        )}
        {label && (
          <span className="text-[10px] uppercase tracking-[0.16em] opacity-70 font-sans">
            {label}
          </span>
        )}
      </span>
      <span className="font-medium">{fmt(secondsLeft)}</span>
    </div>
  );
}
