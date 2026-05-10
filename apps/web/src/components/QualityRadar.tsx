import type { QualityBreakdown } from '@codesense/shared';

const LABELS: { key: keyof QualityBreakdown; short: string }[] = [
  { key: 'correctness', short: 'CORRECT' },
  { key: 'complexity', short: 'COMPLEX' },
  { key: 'readability', short: 'READ' },
  { key: 'edgeCases', short: 'EDGE' },
  { key: 'idiomatic', short: 'IDIOM' },
];

const SIZE = 240;
const CENTER = SIZE / 2;
const RADIUS = SIZE / 2 - 36;

export function QualityRadar({ breakdown }: { breakdown: QualityBreakdown }) {
  const points = LABELS.map((l, i) => {
    const angle = (Math.PI * 2 * i) / LABELS.length - Math.PI / 2;
    const value = breakdown[l.key] / 100;
    return {
      x: CENTER + Math.cos(angle) * RADIUS * value,
      y: CENTER + Math.sin(angle) * RADIUS * value,
      labelX: CENTER + Math.cos(angle) * (RADIUS + 18),
      labelY: CENTER + Math.sin(angle) * (RADIUS + 18),
      angle,
      value: breakdown[l.key],
      short: l.short,
    };
  });

  const ringPoints = (scale: number) =>
    LABELS.map((_, i) => {
      const angle = (Math.PI * 2 * i) / LABELS.length - Math.PI / 2;
      return `${CENTER + Math.cos(angle) * RADIUS * scale},${
        CENTER + Math.sin(angle) * RADIUS * scale
      }`;
    }).join(' ');

  const polyPoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} className="block mx-auto">
      {[0.25, 0.5, 0.75, 1].map((s) => (
        <polygon
          key={s}
          points={ringPoints(s)}
          fill="none"
          stroke="oklch(0.30 0.008 260)"
          strokeWidth="1"
        />
      ))}
      {points.map((p, i) => (
        <line
          key={i}
          x1={CENTER}
          y1={CENTER}
          x2={CENTER + Math.cos(p.angle) * RADIUS}
          y2={CENTER + Math.sin(p.angle) * RADIUS}
          stroke="oklch(0.30 0.008 260)"
          strokeWidth="1"
        />
      ))}
      <polygon
        points={polyPoints}
        fill="oklch(0.78 0.16 60 / 0.2)"
        stroke="oklch(0.78 0.16 60)"
        strokeWidth="1.5"
      />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3" fill="oklch(0.78 0.16 60)" />
      ))}
      {points.map((p, i) => (
        <g key={`l-${i}`}>
          <text
            x={p.labelX}
            y={p.labelY}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fill="oklch(0.68 0.01 80)"
            letterSpacing="0.05em"
          >
            {p.short}
          </text>
          <text
            x={p.labelX}
            y={p.labelY + 11}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            fill="oklch(0.95 0.01 80)"
            fontWeight="500"
          >
            {p.value}
          </text>
        </g>
      ))}
    </svg>
  );
}
