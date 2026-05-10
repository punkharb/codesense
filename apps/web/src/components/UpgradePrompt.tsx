import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ApiRequestError } from '@/lib/api';

interface QuotaDetails {
  used?: number;
  limit?: number;
  resetAt?: string;
  action?: string;
}

export function isQuotaError(err: unknown): err is ApiRequestError {
  return err instanceof ApiRequestError && err.code === 'QUOTA_EXCEEDED';
}

export function UpgradeBanner({ error }: { error: ApiRequestError }) {
  const details = (error.details ?? {}) as QuotaDetails;
  const action =
    details.action === 'generate'
      ? 'problem generations'
      : details.action === 'submission'
        ? 'submissions'
        : details.action === 'battleCreate'
          ? 'battle creations'
          : 'requests';
  return (
    <Card className="p-4 border-accent/40 bg-accent/5 space-y-2">
      <div className="text-[10px] uppercase tracking-wider text-accent font-mono">
        free tier limit hit
      </div>
      <div className="text-sm">
        You've used {details.used ?? '—'} of {details.limit ?? '—'} {action} this month.
        {details.resetAt && (
          <span className="text-muted-foreground">
            {' '}
            Resets {new Date(details.resetAt).toLocaleDateString()}.
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <Button asChild size="sm">
          <Link to="/pricing">Upgrade to Pro</Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link to="/settings/billing">View usage</Link>
        </Button>
      </div>
    </Card>
  );
}
