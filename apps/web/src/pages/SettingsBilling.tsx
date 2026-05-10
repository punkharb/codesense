import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { useBillingUsage, useOpenPortal } from '@/hooks/use-billing';
import type { QuotaProbe } from '@/lib/api';

export function SettingsBilling() {
  const usage = useBillingUsage();
  const portal = useOpenPortal();

  return (
    <div className="max-w-3xl space-y-6 py-2">
      <header className="space-y-1">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
          settings · billing
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Billing</h1>
      </header>

      {usage.isLoading && <Skeleton className="h-32 w-full" />}
      {usage.isError && <ErrorBanner error={usage.error} retry={() => usage.refetch()} />}
      {usage.data && (
        <>
          <Card className="p-5 border-border space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                  current plan
                </div>
                <div className="text-2xl font-semibold tracking-tight mt-1">
                  {usage.data.plan === 'pro' ? 'Pro' : 'Free'}
                </div>
                {usage.data.subscriptionStatus && (
                  <div className="text-xs font-mono text-muted-foreground mt-1">
                    status: {usage.data.subscriptionStatus}
                    {usage.data.currentPeriodEnd &&
                      ` · renews ${new Date(usage.data.currentPeriodEnd).toLocaleDateString()}`}
                  </div>
                )}
                {usage.data.trialEndsAt && (
                  <div className="text-xs font-mono text-accent mt-1">
                    trial ends {new Date(usage.data.trialEndsAt).toLocaleDateString()}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                {usage.data.plan === 'pro' ? (
                  <Button
                    variant="outline"
                    onClick={() => portal.mutate()}
                    disabled={portal.isPending}
                  >
                    {portal.isPending ? 'Opening…' : 'Manage'}
                  </Button>
                ) : (
                  <Button asChild>
                    <Link to="/pricing">Upgrade</Link>
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-5 border-border space-y-4">
            <h2 className="text-lg font-semibold tracking-tight">This month</h2>
            <UsageBar
              label="Problem generations"
              probe={usage.data.usage.generate}
              plan={usage.data.plan}
            />
            <UsageBar
              label="Submissions"
              probe={usage.data.usage.submission}
              plan={usage.data.plan}
            />
            <UsageBar
              label="Battles created"
              probe={usage.data.usage.battleCreate}
              plan={usage.data.plan}
            />
          </Card>
        </>
      )}
    </div>
  );
}

function UsageBar({
  label,
  probe,
  plan,
}: {
  label: string;
  probe: QuotaProbe;
  plan: 'free' | 'pro';
}) {
  const unlimited = plan === 'pro' || !Number.isFinite(probe.limit);
  const ratio = unlimited ? 0 : Math.min(1, probe.used / Math.max(1, probe.limit));
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between text-xs font-mono">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">
          {unlimited ? `${probe.used}` : `${probe.used} / ${probe.limit}`}
        </span>
      </div>
      <div className="h-1.5 bg-muted rounded-sm overflow-hidden">
        <div
          className={
            'h-full transition-all ' +
            (unlimited
              ? 'bg-accent w-1/4'
              : ratio >= 1
                ? 'bg-destructive'
                : ratio >= 0.8
                  ? 'bg-accent'
                  : 'bg-emerald-400')
          }
          style={{ width: unlimited ? '15%' : `${Math.round(ratio * 100)}%` }}
        />
      </div>
    </div>
  );
}
