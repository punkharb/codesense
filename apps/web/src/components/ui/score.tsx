import { useEffect, useState } from 'react';

interface ScoreBarProps {
  label: string;
  value: number;
  max: number;
  animate?: boolean;
  delay?: number;
  sub?: string;
}

export function ScoreBar({ label, value, max, animate = true, delay = 0, sub }: ScoreBarProps) {
  const [v, setV] = useState(animate ? 0 : value);
  useEffect(() => {
    if (!animate) {
      setV(value);
      return;
    }
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, animate, delay]);
  const pct = (v / max) * 100;
  const ratio = value / max;
  const color =
    ratio >= 0.8
      ? 'var(--color-accent)'
      : ratio >= 0.5
        ? 'var(--color-warn)'
        : 'var(--color-danger)';
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-[12px]">
        <span className="text-[var(--color-fg-2)] font-medium">{label}</span>
        <span className="font-mono numeric text-[var(--color-fg-1)]">
          <span className="text-[var(--color-fg-1)]">{value}</span>
          <span className="text-[var(--color-fg-3)]">/{max}</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-[var(--color-bg-1)] overflow-hidden border border-[var(--color-line-1)]">
        <div
          className="h-full rounded-full transition-[width] duration-700 [transition-timing-function:var(--ease-out)]"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      {sub && <div className="text-[11px] text-[var(--color-fg-3)] font-mono">{sub}</div>}
    </div>
  );
}

interface ScoreRingProps {
  value: number;
  max?: number;
  size?: number;
  label?: string;
  animate?: boolean;
}

export function ScoreRing({
  value,
  max = 100,
  size = 132,
  label = 'score',
  animate = true,
}: ScoreRingProps) {
  const [v, setV] = useState(animate ? 0 : value);
  useEffect(() => {
    if (!animate) {
      setV(value);
      return;
    }
    const t = setTimeout(() => setV(value), 200);
    return () => clearTimeout(t);
  }, [value, animate]);
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const dash = (v / max) * c;
  const ratio = value / max;
  const color =
    ratio >= 0.8
      ? 'var(--color-accent)'
      : ratio >= 0.5
        ? 'var(--color-warn)'
        : 'var(--color-danger)';
  return (
    <div
      className="relative inline-flex flex-col items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-line-2)"
          strokeWidth="3"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          style={{ transition: 'stroke-dasharray 900ms var(--ease-out)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono numeric text-[42px] leading-none font-medium" style={{ color }}>
          {value}
        </span>
        <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-fg-3)] mt-1">
          {label}
        </span>
      </div>
    </div>
  );
}
