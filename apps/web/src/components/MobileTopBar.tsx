import { Layers, Search } from 'lucide-react';
import { CodebattleLogo } from './CommandBar';

interface Props {
  onOpenCmd: () => void;
  onOpenMenu: () => void;
}

export function MobileTopBar({ onOpenCmd, onOpenMenu }: Props) {
  return (
    <div className="lg:hidden h-12 border-b border-[var(--color-line-2)] bg-[var(--color-bg-0)] flex items-center justify-between px-4">
      <div className="flex items-center gap-2">
        <span className="text-[var(--color-accent)]">
          <CodebattleLogo size={18} />
        </span>
        <span className="font-medium text-[14px] tracking-[-0.01em]">codebattle</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={onOpenCmd}
          className="h-9 w-9 inline-flex items-center justify-center rounded-[var(--radius-md)] text-[var(--color-fg-2)] hover:text-[var(--color-fg-1)] hover:bg-[var(--color-bg-3)]"
          aria-label="Open command bar"
        >
          <Search size={15} />
        </button>
        <button
          onClick={onOpenMenu}
          className="h-9 w-9 inline-flex items-center justify-center rounded-[var(--radius-md)] text-[var(--color-fg-2)] hover:text-[var(--color-fg-1)] hover:bg-[var(--color-bg-3)]"
          aria-label="Open menu"
        >
          <Layers size={15} />
        </button>
      </div>
    </div>
  );
}
