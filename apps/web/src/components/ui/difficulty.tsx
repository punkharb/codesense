interface Props {
  level: 1 | 2 | 3 | 4 | 5;
  className?: string;
}

const COLORS: Record<number, string> = {
  1: 'var(--color-success)',
  2: 'var(--color-success)',
  3: 'var(--color-warn)',
  4: 'var(--color-warn)',
  5: 'var(--color-danger)',
};

const LABELS: Record<number, string> = {
  1: 'Easy',
  2: 'Easy+',
  3: 'Medium',
  4: 'Hard',
  5: 'Brutal',
};

export function Difficulty({ level, className }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--color-fg-2)] ${className ?? ''}`}
    >
      <span className="inline-flex items-end gap-[2px] h-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className="w-[3px] rounded-[1px]"
            style={{
              height: `${i * 2 + 2}px`,
              background: i <= level ? COLORS[level] : 'var(--color-line-2)',
            }}
          />
        ))}
      </span>
      <span className="uppercase tracking-wider">{LABELS[level]}</span>
    </span>
  );
}
