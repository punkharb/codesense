import { cn } from '@/lib/utils';

type Tone = 'success' | 'danger' | 'warn' | 'accent';

const COLORS: Record<Tone, string> = {
  success: 'var(--color-success)',
  danger: 'var(--color-danger)',
  warn: 'var(--color-warn)',
  accent: 'var(--color-accent)',
};

interface Props {
  tone?: Tone;
  label?: string;
  className?: string;
}

export function LiveDot({ tone = 'success', label, className }: Props) {
  const c = COLORS[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em]',
        className,
      )}
      style={{ color: c }}
    >
      <span className="relative inline-flex w-1.5 h-1.5">
        <span
          className="absolute inset-0 rounded-full"
          style={{ background: c, animation: 'pulse-dot 1.6s ease-in-out infinite' }}
        />
        <span
          className="absolute inset-[-3px] rounded-full"
          style={{ background: c, opacity: 0.18 }}
        />
      </span>
      {label}
    </span>
  );
}
