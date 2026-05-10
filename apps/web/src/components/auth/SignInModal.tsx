import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useRequestAuthLink } from '@/hooks/use-me';
import { ErrorBanner } from '@/components/ErrorBanner';

export function SignInModal({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const request = useRequestAuthLink();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return;
    request.mutate(email, { onSuccess: () => setSent(true) });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-title"
    >
      <div className="w-full max-w-md rounded-md border border-border bg-card shadow-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="signin-title" className="text-lg font-semibold tracking-tight">
            Sign in
          </h2>
          <button
            onClick={onClose}
            className="text-xs font-mono text-muted-foreground hover:text-foreground"
            aria-label="Close"
          >
            close
          </button>
        </div>
        {sent ? (
          <div className="space-y-2 text-sm">
            <p className="text-foreground font-medium">Check your inbox.</p>
            <p className="text-muted-foreground text-xs">
              Click the link from <span className="font-mono">{email}</span> to finish. The link
              works for 15 minutes.
            </p>
            <p className="text-[10px] text-muted-foreground">
              Dev: stub provider writes links to <code>data/auth-links.log</code>.
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <p className="text-xs text-muted-foreground">
              No password. We mail you a sign-in link. Anonymous progress merges to your account.
            </p>
            <label className="block">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                email
              </span>
              <input
                type="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full mt-1 bg-background border border-border rounded-sm px-3 py-2 font-mono text-sm focus:outline-none focus:border-accent"
              />
            </label>
            {request.isError && <ErrorBanner error={request.error} />}
            <Button type="submit" className="w-full" disabled={request.isPending || !email}>
              {request.isPending ? 'Sending…' : 'Send link'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
