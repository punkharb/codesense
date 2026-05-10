import { useEffect, useState } from 'react';

interface Shortcut {
  keys: string;
  label: string;
}

const SHORTCUTS: Shortcut[] = [
  { keys: 'Ctrl/⌘ + Enter', label: 'Submit code on play / battle pages' },
  { keys: '?', label: 'Open this shortcuts panel' },
  { keys: 'Esc', label: 'Close any modal' },
];

export function ShortcutsPanel() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isFormField =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (!isFormField && e.key === '?') {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-md border border-border bg-card shadow-xl p-6 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="shortcuts-title" className="text-lg font-semibold tracking-tight">
            Keyboard shortcuts
          </h2>
          <button
            onClick={() => setOpen(false)}
            className="text-xs font-mono text-muted-foreground hover:text-foreground"
            aria-label="Close shortcuts"
          >
            close
          </button>
        </div>
        <ul className="space-y-1.5 text-sm">
          {SHORTCUTS.map((s) => (
            <li key={s.keys} className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{s.label}</span>
              <kbd className="font-mono text-xs border border-border bg-muted/40 px-1.5 py-0.5 rounded-sm">
                {s.keys}
              </kbd>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-muted-foreground pt-2 border-t border-border">
          Press ? anywhere to reopen this panel.
        </p>
      </div>
    </div>
  );
}
