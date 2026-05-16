import { Link, useLocation } from '@tanstack/react-router';
import { History, Home, Layers, Settings, Target, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface Item {
  to: string;
  label: string;
  icon: ReactNode;
}

const ITEMS: Item[] = [
  { to: '/dashboard', label: 'Home', icon: <Home size={15} /> },
  { to: '/daily', label: 'Daily', icon: <Target size={15} /> },
  { to: '/leaderboard', label: 'Leaderboard', icon: <Trophy size={15} /> },
  { to: '/history', label: 'History', icon: <History size={15} /> },
  { to: '/settings/billing', label: 'Billing', icon: <Settings size={15} /> },
];

export function MobileMenu({ open, onClose }: Props) {
  const loc = useLocation();
  if (!open) return null;
  return (
    <div
      className="lg:hidden fixed inset-0 z-40 bg-[var(--color-bg-0)]/90 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="absolute top-12 right-0 w-[260px] bg-[var(--color-bg-1)] border-l border-[var(--color-line-2)] h-[calc(100vh-48px)] p-3"
        onClick={(e) => e.stopPropagation()}
      >
        {ITEMS.map((it) => {
          const active = loc.pathname === it.to;
          return (
            <Link
              key={it.to}
              to={it.to}
              onClick={onClose}
              className={cn(
                'w-full flex items-center gap-2.5 h-10 px-3 rounded-[var(--radius-sm)] text-[14px]',
                active
                  ? 'bg-[var(--color-bg-3)] text-[var(--color-fg-1)]'
                  : 'text-[var(--color-fg-3)]',
              )}
            >
              {it.icon}
              <span>{it.label}</span>
            </Link>
          );
        })}
        <div className="pt-3 mt-3 border-t border-[var(--color-line-2)]">
          <div className="px-3 text-[10px] uppercase tracking-[0.18em] font-mono text-[var(--color-fg-4)]">
            <Layers size={10} className="inline -mt-0.5 mr-1" />
            Quick
          </div>
        </div>
      </div>
    </div>
  );
}
