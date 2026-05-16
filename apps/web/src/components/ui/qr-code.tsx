import { useMemo } from 'react';

interface Props {
  value: string;
  size?: number;
  fg?: string;
  bg?: string;
}

const N = 25;

export function QRCode({
  value,
  size = 180,
  fg = 'var(--color-fg-1)',
  bg = 'var(--color-bg-1)',
}: Props) {
  const grid = useMemo(() => {
    const g: boolean[][] = Array.from({ length: N }, () => Array<boolean>(N).fill(false));
    let h = 0;
    for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0;
    let r = h ^ 0xdeadbeef;
    const rnd = () => {
      r = (r * 1664525 + 1013904223) | 0;
      return (r >>> 0) / 0xffffffff;
    };
    for (let y = 0; y < N; y++) {
      const row = g[y]!;
      for (let x = 0; x < N; x++) row[x] = rnd() > 0.5;
    }
    const place = (ox: number, oy: number) => {
      for (let y = 0; y < 7; y++) {
        const row = g[oy + y]!;
        for (let x = 0; x < 7; x++) {
          const on =
            x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
          row[ox + x] = on;
        }
      }
    };
    place(0, 0);
    place(N - 7, 0);
    place(0, N - 7);
    return g;
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${N} ${N}`}
      style={{ background: bg, borderRadius: 8 }}
    >
      <rect width={N} height={N} fill={bg} />
      {grid.map((row, y) =>
        row.map((on, x) =>
          on ? (
            <rect
              key={`${x}-${y}`}
              x={x + 0.05}
              y={y + 0.05}
              width={0.9}
              height={0.9}
              fill={fg}
              rx="0.18"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}
