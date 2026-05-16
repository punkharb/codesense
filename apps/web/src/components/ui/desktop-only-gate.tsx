import { Code } from 'lucide-react';

interface Props {
  feature?: string;
}

export function DesktopOnlyGate({ feature = 'The editor' }: Props) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-5 bg-[var(--color-bg-1)]">
      <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--color-bg-3)] border border-[var(--color-line-2)] inline-flex items-center justify-center text-[var(--color-fg-2)]">
        <Code size={20} />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="text-[18px] font-semibold text-[var(--color-fg-1)] tracking-[-0.01em]">
          Open on desktop
        </div>
        <div className="text-[13px] text-[var(--color-fg-3)] max-w-[36ch]">
          {feature} needs a wider screen. Open this link on your laptop to continue.
        </div>
      </div>
    </div>
  );
}
