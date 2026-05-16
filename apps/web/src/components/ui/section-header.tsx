import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  eyebrow?: ReactNode;
  title: string;
  sub?: string;
  children?: ReactNode;
  className?: string;
}

export function SectionHeader({ eyebrow, title, sub, children, className }: Props) {
  return (
    <div className={cn('flex items-end justify-between gap-6 flex-wrap', className)}>
      <div className="flex flex-col gap-1">
        {eyebrow && (
          <div className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-fg-3)] font-mono inline-flex items-center gap-2">
            {eyebrow}
          </div>
        )}
        <h2 className="text-[24px] font-semibold tracking-[-0.015em] text-[var(--color-fg-1)]">
          {title}
        </h2>
        {sub && <p className="text-[13px] text-[var(--color-fg-3)] max-w-[60ch]">{sub}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}
