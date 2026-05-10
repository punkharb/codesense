import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useRequestAuthLink } from '@/hooks/use-me';
import { ErrorBanner } from '@/components/ErrorBanner';

export function SignIn() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const request = useRequestAuthLink();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return;
    request.mutate(email, { onSuccess: () => setSent(true) });
  };

  return (
    <div className="max-w-md mx-auto py-16 space-y-6">
      <header className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="text-sm text-muted-foreground">
          Email-only. No password. We mail you a sign-in link that lasts 15 minutes.
        </p>
      </header>

      <Card className="p-6 border-border">
        {sent ? (
          <div className="space-y-3 text-sm text-center">
            <p className="text-foreground font-medium">Check your inbox.</p>
            <p className="text-muted-foreground">
              We sent a link to <span className="font-mono">{email}</span>. Click it to finish
              signing in.
            </p>
            <p className="text-[11px] text-muted-foreground">
              Dev tip: if you're using the stub email provider, check{' '}
              <code className="font-mono">data/auth-links.log</code> or the API logs.
            </p>
            <Button variant="outline" size="sm" onClick={() => setSent(false)}>
              Use a different email
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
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
              {request.isPending ? 'Sending…' : 'Send sign-in link'}
            </Button>
            <p className="text-[11px] text-muted-foreground text-center">
              By continuing you agree to be a kind human.
            </p>
          </form>
        )}
      </Card>

      <div className="text-xs font-mono text-center text-muted-foreground">
        <Link to="/dashboard" className="hover:text-foreground">
          ← back to arena
        </Link>
      </div>
    </div>
  );
}
