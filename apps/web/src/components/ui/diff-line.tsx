type Kind = 'context' | 'add' | 'del';

interface Props {
  kind: Kind;
  n: number;
  text: string;
}

const STYLES: Record<Kind, { bg: string; fg: string; marker: string }> = {
  context: { bg: 'transparent', fg: 'var(--color-fg-2)', marker: ' ' },
  add: { bg: 'var(--color-success-soft)', fg: 'var(--color-success)', marker: '+' },
  del: { bg: 'var(--color-danger-soft)', fg: 'var(--color-danger)', marker: '−' },
};

export function DiffLine({ kind, n, text }: Props) {
  const s = STYLES[kind];
  return (
    <div
      className="grid grid-cols-[40px_16px_1fr] font-mono text-[12.5px] leading-[1.55]"
      style={{ background: s.bg }}
    >
      <span className="text-right pr-3 text-[var(--color-fg-4)] select-none">{n}</span>
      <span className="text-center select-none" style={{ color: s.fg }}>
        {s.marker}
      </span>
      <span className="pl-2 text-[var(--color-fg-1)] whitespace-pre">{text}</span>
    </div>
  );
}
