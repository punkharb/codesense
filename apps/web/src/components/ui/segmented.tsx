import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Tab {
  id: string;
  label: string;
  icon?: ReactNode;
  count?: number;
}

interface TabsProps {
  tabs: Tab[];
  value: string;
  onChange: (id: string) => void;
  size?: 'sm' | 'md';
  className?: string;
}

const TAB_SIZES = { sm: 'h-8 text-[12px]', md: 'h-9 text-[13px]' };

export function SegmentedTabs({ tabs, value, onChange, size = 'md', className }: TabsProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--color-bg-2)] border border-[var(--color-line-1)]',
        className,
      )}
    >
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            TAB_SIZES[size],
            'px-3 rounded-[var(--radius-sm)] font-medium transition-colors duration-[var(--duration-fast)] inline-flex items-center gap-1.5',
            value === t.id
              ? 'bg-[var(--color-bg-3)] text-[var(--color-fg-1)] shadow-[var(--shadow-1)]'
              : 'text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)]',
          )}
        >
          {t.icon}
          {t.label}
          {t.count !== undefined && (
            <span className="text-[var(--color-fg-3)] font-mono">·{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

interface SegOption {
  value: string;
  label: string;
}

interface SegmentedProps {
  options: SegOption[];
  value: string;
  onChange: (v: string) => void;
}

export function Segmented({ options, value, onChange }: SegmentedProps) {
  return (
    <div className="inline-flex p-1 rounded-[var(--radius-md)] bg-[var(--color-bg-2)] border border-[var(--color-line-1)]">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-7 px-2.5 rounded-[var(--radius-sm)] text-[12px] font-medium transition-colors',
            value === o.value
              ? 'bg-[var(--color-bg-3)] text-[var(--color-fg-1)]'
              : 'text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)]',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
