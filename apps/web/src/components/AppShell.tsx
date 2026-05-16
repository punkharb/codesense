import { useEffect, useState } from 'react';
import { Outlet, useLocation } from '@tanstack/react-router';
import { Sidebar } from './Sidebar';
import { MobileTopBar } from './MobileTopBar';
import { MobileMenu } from './MobileMenu';
import { CommandBar } from './CommandBar';

const EDGE_PREFIXES = ['/play/', '/battle/'];

export function AppShell() {
  const [cmdOpen, setCmdOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const loc = useLocation();
  const isEdge = EDGE_PREFIXES.some((p) => loc.pathname.startsWith(p)) && !loc.pathname.endsWith('/result');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--color-bg-1)] text-[var(--color-fg-1)]">
      <Sidebar onOpenCmd={() => setCmdOpen(true)} />
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <MobileTopBar
          onOpenCmd={() => setCmdOpen(true)}
          onOpenMenu={() => setMenuOpen(true)}
        />
        <main id="main" className="flex-1 overflow-y-auto">
          {isEdge ? (
            <Outlet />
          ) : (
            <div className="px-6 lg:px-8 py-6">
              <Outlet />
            </div>
          )}
        </main>
      </div>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <CommandBar open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
