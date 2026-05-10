import { useEffect, useRef } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useVerifyAuthToken } from '@/hooks/use-me';
import { Card } from '@/components/ui/card';
import { ErrorBanner } from '@/components/ErrorBanner';

export function AuthVerify() {
  const navigate = useNavigate();
  const verify = useVerifyAuthToken();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (!token) return;
    fired.current = true;
    verify.mutate(
      { token },
      {
        onSuccess: () => {
          setTimeout(() => navigate({ to: '/dashboard' }), 800);
        },
      },
    );
  }, [navigate, verify]);

  return (
    <div className="max-w-md mx-auto py-16">
      <Card className="p-6 border-border space-y-3 text-center">
        {verify.isPending && <p className="text-sm">Verifying your link…</p>}
        {verify.isError && <ErrorBanner error={verify.error} />}
        {verify.isSuccess && (
          <>
            <p className="text-sm font-medium text-emerald-400">Signed in.</p>
            {verify.data.claimed.submissions + verify.data.claimed.battles > 0 && (
              <p className="text-xs text-muted-foreground">
                Imported {verify.data.claimed.submissions} submission(s) and{' '}
                {verify.data.claimed.battles} battle(s) from your anonymous session.
              </p>
            )}
            <p className="text-xs text-muted-foreground">Redirecting to dashboard…</p>
          </>
        )}
      </Card>
    </div>
  );
}
