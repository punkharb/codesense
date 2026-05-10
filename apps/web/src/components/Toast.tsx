import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

let setToastFn: ((msg: string | null) => void) | null = null;

export function showToast(msg: string) {
  setToastFn?.(msg);
  setTimeout(() => setToastFn?.(null), 2000);
}

export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    setToastFn = setMsg;
    return () => {
      setToastFn = null;
    };
  }, []);

  return (
    <div
      aria-live="polite"
      className={cn(
        'fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-200',
        msg ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none',
      )}
    >
      {msg && (
        <div className="bg-foreground text-background px-4 py-2 rounded-sm font-mono text-xs shadow-lg">
          {msg}
        </div>
      )}
    </div>
  );
}
