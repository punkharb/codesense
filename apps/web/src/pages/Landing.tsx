import { Link } from '@tanstack/react-router';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useCurated } from '@/hooks/use-problems';
import { trackEvent } from '@/lib/analytics';

export function Landing() {
  const curated = useCurated();
  const featured = curated.data?.slice(0, 3);

  useEffect(() => {
    trackEvent('landed');
  }, []);

  return (
    <div className="space-y-24 max-w-5xl mx-auto pb-16">
      <Hero />

      <section className="grid lg:grid-cols-3 gap-6">
        <Feature
          title="Real code, not multiple choice"
          body="Write actual implementations in TypeScript, JavaScript, Python, or Java. The sandbox runs your code against hidden tests. No fluff."
        />
        <Feature
          title="Five-axis quality score"
          body="Correctness, complexity, readability, edge cases, idiomatic style. Every dimension scored independently — see exactly where your code is strong and where it isn't."
        />
        <Feature
          title="Async battles"
          body="Generate a problem, share a link, race a friend on the same prompt. AI adjudicates the close calls. Higher quality wins."
        />
      </section>

      <section>
        <h2 className="text-2xl font-semibold tracking-tight mb-6">Try a curated problem</h2>
        {curated.isLoading && <div className="h-32 bg-muted/40 rounded-md animate-pulse" />}
        {featured && (
          <div className="grid sm:grid-cols-3 gap-3">
            {featured.map((p) => (
              <Link
                key={p.id}
                to="/play/$source/$problemId"
                params={{ source: 'curated', problemId: p.id }}
                onClick={() => trackEvent('viewed_problem', { problemId: p.id, source: 'curated' })}
                className="block border border-border bg-card hover:border-accent/40 hover:bg-muted/40 rounded-md px-4 py-3 transition-all group"
              >
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-1">
                  {p.difficulty}
                </div>
                <div className="font-medium tracking-tight group-hover:text-accent transition-colors">
                  {p.title}
                </div>
                {p.tags && (
                  <div className="flex flex-wrap gap-1 mt-2 text-[10px] font-mono text-muted-foreground">
                    {p.tags.slice(0, 3).map((t) => (
                      <span key={t} className="px-1.5 py-0.5 border border-border rounded-sm">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-border pt-12">
        <h2 className="text-2xl font-semibold tracking-tight mb-2">How scoring works</h2>
        <p className="text-sm text-muted-foreground mb-6 max-w-2xl">
          Server runs your code in an isolated VM against hidden tests. AI then judges quality
          across five weighted dimensions plus problem-specific rubric insights — pattern choices
          that the strong solution should reflect.
        </p>
        <div className="grid sm:grid-cols-5 gap-2">
          {[
            { label: 'Correctness', weight: 50 },
            { label: 'Complexity', weight: 15 },
            { label: 'Readability', weight: 10 },
            { label: 'Edge cases', weight: 15 },
            { label: 'Idiomatic', weight: 10 },
          ].map((d) => (
            <div key={d.label} className="border border-border rounded-md p-3 bg-card">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                {d.label}
              </div>
              <div className="text-lg font-mono tabular-nums mt-1">{d.weight}%</div>
            </div>
          ))}
        </div>
        <Link
          to="/docs/scoring"
          className="text-xs font-mono text-accent hover:underline inline-block mt-4"
        >
          read the full scoring doc →
        </Link>
      </section>

      <section className="text-center space-y-4 pt-12 border-t border-border">
        <h2 className="text-3xl font-semibold tracking-tight">No signup, just write code</h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Anonymous session by default. Sign in later if you want streaks, leaderboards, and battle
          invites that survive a browser clear.
        </p>
        <div className="flex justify-center gap-3">
          <Button asChild>
            <Link to="/dashboard" onClick={() => trackEvent('cta_dashboard')}>
              Open the arena
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/docs/scoring">How scoring works</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

function Hero() {
  return (
    <section className="pt-12 pb-8 space-y-6 text-center">
      <div className="inline-flex items-center gap-2 px-3 py-1 border border-border rounded-full text-[10px] uppercase tracking-wider font-mono text-muted-foreground">
        <span className="size-1.5 rounded-full bg-accent" />
        Live · async battles · AI-graded
      </div>
      <h1 className="text-5xl sm:text-6xl font-semibold tracking-tight max-w-3xl mx-auto">
        The code judge that <span className="text-accent">scores how you think.</span>
      </h1>
      <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
        Solve curated problems or generate fresh ones with AI. Submit your code, get a five-axis
        quality score, then duel a friend in a 30-minute async battle.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Button asChild size="lg">
          <Link to="/dashboard" onClick={() => trackEvent('cta_hero_primary')}>
            Try without signup
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link to="/docs/scoring">See the rubric</Link>
        </Button>
      </div>
    </section>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div className="border border-border rounded-md p-5 bg-card space-y-2">
      <h3 className="text-base font-semibold tracking-tight">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}
