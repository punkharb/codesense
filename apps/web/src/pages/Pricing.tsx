import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useMe } from '@/hooks/use-me';
import { useStartCheckout } from '@/hooks/use-billing';
import { ErrorBanner } from '@/components/ErrorBanner';

export function Pricing() {
  const [interval, setInterval] = useState<'monthly' | 'yearly'>('monthly');
  const me = useMe();
  const checkout = useStartCheckout();
  const isAuthed = !!me.data?.user;
  const isPro = me.data?.user?.plan === 'pro';

  return (
    <div className="max-w-4xl mx-auto py-12 space-y-10">
      <header className="space-y-3 text-center">
        <h1 className="text-4xl font-semibold tracking-tight">Pricing</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Free covers serious daily practice. Pro removes the ceilings and unlocks Pro AI feedback,
          custom rubrics, and unlimited battles.
        </p>
        <div className="inline-flex items-center gap-1 border border-border rounded-md p-0.5 mt-4">
          <Button
            variant={interval === 'monthly' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setInterval('monthly')}
            className="font-mono"
          >
            monthly
          </Button>
          <Button
            variant={interval === 'yearly' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setInterval('yearly')}
            className="font-mono"
          >
            yearly · save 17%
          </Button>
        </div>
      </header>

      <div className="grid sm:grid-cols-2 gap-4">
        <Tier
          title="Free"
          price={0}
          interval="forever"
          features={[
            '30 problem generations / month',
            '100 submissions / month',
            '10 battle creations / month',
            'Standard AI feedback',
            'History retained 30 days',
          ]}
          cta={
            <Button variant="outline" className="w-full" disabled>
              Current
            </Button>
          }
        />
        <Tier
          title="Pro"
          price={interval === 'monthly' ? 9 : 90}
          interval={interval === 'monthly' ? 'per month' : 'per year'}
          highlight
          features={[
            'Unlimited problem generation',
            'Unlimited battles',
            'Pro AI feedback (longer-context model)',
            'Custom rubric uploads',
            'Full history retention',
            'Profile customisation',
            'Pro badge on profile + leaderboard',
          ]}
          cta={
            isPro ? (
              <Button asChild variant="outline" className="w-full">
                <Link to="/settings/billing">Manage plan</Link>
              </Button>
            ) : isAuthed ? (
              <Button
                className="w-full"
                disabled={checkout.isPending}
                onClick={() => checkout.mutate(interval)}
              >
                {checkout.isPending ? 'Redirecting…' : '14-day free trial'}
              </Button>
            ) : (
              <Button asChild className="w-full">
                <Link to="/sign-in">Sign in to start</Link>
              </Button>
            )
          }
        />
      </div>

      {checkout.isError && <ErrorBanner error={checkout.error} />}

      <section className="border-t border-border pt-8 space-y-3 text-sm text-muted-foreground">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">FAQ</h2>
        <details className="border border-border rounded-md p-3">
          <summary className="text-foreground cursor-pointer">
            What counts toward the free tier limits?
          </summary>
          <p className="mt-2">
            Each problem generation, code submission, and battle creation consumes one quota unit
            per UTC month. Quotas reset on the 1st.
          </p>
        </details>
        <details className="border border-border rounded-md p-3">
          <summary className="text-foreground cursor-pointer">What's "Pro AI feedback"?</summary>
          <p className="mt-2">
            Pro routes use a longer-context model that gives more thorough rubric reasoning and
            specific suggestions. Standard model is sufficient for fast scoring.
          </p>
        </details>
        <details className="border border-border rounded-md p-3">
          <summary className="text-foreground cursor-pointer">Can I cancel anytime?</summary>
          <p className="mt-2">
            Yes — manage your subscription in the Stripe Customer Portal from the billing page. You
            keep Pro until the end of the current billing period.
          </p>
        </details>
      </section>
    </div>
  );
}

function Tier({
  title,
  price,
  interval,
  features,
  cta,
  highlight,
}: {
  title: string;
  price: number;
  interval: string;
  features: string[];
  cta: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <Card
      className={
        'p-6 space-y-5 ' + (highlight ? 'border-accent/40 bg-accent/[0.03]' : 'border-border')
      }
    >
      <div className="space-y-1">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
          {title}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-semibold tracking-tight">${price}</span>
          <span className="text-xs font-mono text-muted-foreground">{interval}</span>
        </div>
      </div>
      <ul className="space-y-1.5 text-sm">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2">
            <span className="text-accent mt-0.5">✓</span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
      {cta}
    </Card>
  );
}
