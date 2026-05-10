import type { Difficulty } from '@codesense/shared';
import { cn } from '@/lib/utils';

const styles: Record<Difficulty, string> = {
  easy: 'border-emerald-500/40 text-emerald-400',
  medium: 'border-accent/40 text-accent',
  hard: 'border-destructive/40 text-destructive',
};

export function DifficultyBadge({ value }: { value: Difficulty }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider border rounded-sm',
        styles[value],
      )}
    >
      {value}
    </span>
  );
}
