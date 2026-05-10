import { cn } from '@/lib/utils';

export function ScoreBadge({ score, large = false }: { score: number; large?: boolean }) {
  const tone =
    score >= 80
      ? 'text-emerald-400 border-emerald-500/40'
      : score >= 50
        ? 'text-accent border-accent/40'
        : 'text-destructive border-destructive/40';

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center font-mono border rounded-sm tabular-nums',
        large ? 'text-5xl px-6 py-3' : 'text-sm px-2 py-0.5',
        tone,
      )}
    >
      {score}
    </span>
  );
}
