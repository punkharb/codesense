interface Props {
  name: string | null;
  size?: number;
  color?: string;
  online?: boolean;
}

const PALETTE = ['#ff5b1f', '#6aa3ff', '#4ec9a4', '#e0b341', '#d29bf5', '#f0556b'];

export function Avatar({ name, size = 28, color, online }: Props) {
  const initial = (name ?? '?').slice(0, 1).toUpperCase();
  const hash = (name ?? 'x').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const bg = color ?? PALETTE[hash % PALETTE.length];
  return (
    <span className="relative inline-flex" style={{ width: size, height: size }}>
      <span
        className="inline-flex items-center justify-center rounded-full font-medium font-mono"
        style={{
          width: size,
          height: size,
          background: `linear-gradient(135deg, ${bg}, ${bg}aa)`,
          color: '#0a0506',
          fontSize: size * 0.42,
          letterSpacing: '-0.02em',
          boxShadow: `inset 0 0 0 1px ${bg}88, inset 0 1px 0 0 #ffffff20`,
        }}
      >
        {initial}
      </span>
      {online !== undefined && (
        <span
          className="absolute -bottom-0 -right-0 rounded-full border-2 border-[var(--color-bg-1)]"
          style={{
            width: size * 0.32,
            height: size * 0.32,
            background: online ? 'var(--color-success)' : 'var(--color-fg-4)',
          }}
        />
      )}
    </span>
  );
}
