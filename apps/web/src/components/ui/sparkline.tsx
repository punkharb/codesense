interface Props {
  data: number[];
  w?: number;
  h?: number;
  color?: string;
}

export function Sparkline({ data, w = 80, h = 24, color = 'var(--color-accent)' }: Props) {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const step = w / (data.length - 1 || 1);
  const points = data
    .map((v, i) => `${i * step},${h - ((v - min) / span) * h}`)
    .join(' ');
  return (
    <svg width={w} height={h}>
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.9"
      />
      <polyline points={`${points} ${w},${h} 0,${h}`} fill={color} opacity="0.08" />
    </svg>
  );
}
