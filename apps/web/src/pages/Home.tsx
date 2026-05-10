import { useState } from 'react';
import { useNavigate, Link } from '@tanstack/react-router';
import type { Difficulty, Language } from '@codesense/shared';
import { useCurated, useGenerateProblem } from '@/hooks/use-problems';
import { useCreateBattle } from '@/hooks/use-battles';
import { useHistory } from '@/hooks/use-submissions';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { DifficultyBadge } from '@/components/DifficultyBadge';
import { ScoreBadge } from '@/components/ScoreBadge';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { isQuotaError, UpgradeBanner } from '@/components/UpgradePrompt';

export function Home() {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [theme, setTheme] = useState('');
  const [genLanguage, setGenLanguage] = useState<Language>('typescript');
  const [battleLanguage, setBattleLanguage] = useState<Language>('typescript');
  const navigate = useNavigate();

  const curated = useCurated();
  const history = useHistory();
  const generate = useGenerateProblem();
  const createBattle = useCreateBattle();

  const onGenerate = () => {
    generate.mutate(
      { difficulty, theme: theme.trim() || null, language: genLanguage },
      {
        onSuccess: (problem) =>
          navigate({
            to: '/play/$source/$problemId',
            params: { source: 'generated', problemId: problem.id },
          }),
      },
    );
  };

  const onCreateBattle = () => {
    createBattle.mutate(
      { difficulty, theme: theme.trim() || null, language: battleLanguage },
      {
        onSuccess: (data) =>
          navigate({ to: '/battle/$battleId', params: { battleId: data.battle.id } }),
      },
    );
  };

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Pick a problem, generate a fresh one, or duel a friend. AI scores your code on
          correctness, complexity, readability, edge cases, and idiom.
        </p>
      </header>

      <div className="grid lg:grid-cols-3 gap-4">
        <ActionCard
          title="Solve a curated problem"
          subtitle={`${curated.data?.length ?? '—'} hand-picked problems`}
          icon="◆"
          accent
        >
          {curated.isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <ul className="space-y-1.5">
              {curated.data?.slice(0, 4).map((p) => (
                <li key={p.id}>
                  <Link
                    to="/play/$source/$problemId"
                    params={{ source: 'curated', problemId: p.id }}
                    className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-sm hover:bg-muted/40 transition-colors group"
                  >
                    <span className="text-sm truncate group-hover:text-accent transition-colors">
                      {p.title}
                    </span>
                    <DifficultyBadge value={p.difficulty} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </ActionCard>

        <ActionCard title="Generate a problem" subtitle="Fresh from the AI" icon="✦">
          <div className="space-y-3">
            <div className="flex gap-1.5">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <Button
                  key={d}
                  variant={difficulty === d ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setDifficulty(d)}
                  className="font-mono flex-1"
                >
                  {d}
                </Button>
              ))}
            </div>
            <input
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="theme (optional)"
              className="w-full bg-background border border-border rounded-sm px-3 py-2 font-mono text-xs focus:outline-none focus:border-accent"
              maxLength={100}
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                language
              </span>
              <LanguagePicker value={genLanguage} onChange={setGenLanguage} size="sm" />
            </div>
            {generate.isError &&
              (isQuotaError(generate.error) ? (
                <UpgradeBanner error={generate.error} />
              ) : (
                <ErrorBanner error={generate.error} />
              ))}
            <Button onClick={onGenerate} disabled={generate.isPending} className="w-full">
              {generate.isPending ? 'Generating…' : 'Generate'}
            </Button>
          </div>
        </ActionCard>

        <ActionCard title="Battle" subtitle="Async duel · 30 min clock" icon="⚔">
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Generates a fresh problem. Share the URL with one other player. Higher quality wins.
            </p>
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                language
              </span>
              <LanguagePicker value={battleLanguage} onChange={setBattleLanguage} size="sm" />
            </div>
            {createBattle.isError &&
              (isQuotaError(createBattle.error) ? (
                <UpgradeBanner error={createBattle.error} />
              ) : (
                <ErrorBanner error={createBattle.error} />
              ))}
            <Button onClick={onCreateBattle} disabled={createBattle.isPending} className="w-full">
              {createBattle.isPending ? 'Creating…' : 'Start a battle'}
            </Button>
          </div>
        </ActionCard>
      </div>

      <section className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">All problems</h2>
          {curated.isLoading && (
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          )}
          {curated.isError && <ErrorBanner error={curated.error} retry={() => curated.refetch()} />}
          {curated.data && (
            <div className="grid sm:grid-cols-2 gap-2">
              {curated.data.map((p) => (
                <Link
                  key={p.id}
                  to="/play/$source/$problemId"
                  params={{ source: 'curated', problemId: p.id }}
                  className="block border border-border bg-card hover:bg-muted/40 hover:border-accent/40 rounded-sm px-4 py-3 transition-all group"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="font-medium tracking-tight group-hover:text-accent transition-colors">
                      {p.title}
                    </span>
                    <DifficultyBadge value={p.difficulty} />
                  </div>
                  {p.tags && (
                    <div className="flex flex-wrap gap-1 text-[10px] font-mono text-muted-foreground">
                      {p.tags.map((t) => (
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
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">Recent activity</h2>
          {history.isLoading && (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          )}
          {history.data && history.data.length === 0 && (
            <Card className="p-6 border-border text-center">
              <p className="text-sm text-muted-foreground">
                No submissions yet. Pick a problem to get started.
              </p>
            </Card>
          )}
          {history.data && history.data.length > 0 && (
            <ul className="space-y-2">
              {history.data.slice(0, 5).map((s) => (
                <li key={s.id}>
                  <Link
                    to="/result/$submissionId"
                    params={{ submissionId: s.id }}
                    className="flex items-center gap-3 px-3 py-2 border border-border bg-card hover:border-accent/40 rounded-sm transition-colors group"
                  >
                    <ScoreBadge score={s.qualityScore} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm truncate group-hover:text-accent transition-colors">
                        {s.problemTitle}
                      </div>
                      <div className="text-[10px] font-mono text-muted-foreground">
                        {s.passed}/{s.passed + s.failed} tests · {timeAgo(s.createdAt)}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {history.data && history.data.length > 5 && (
            <Link to="/history" className="text-xs font-mono text-accent hover:underline">
              View all {history.data.length} →
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}

function ActionCard({
  title,
  subtitle,
  icon,
  children,
  accent = false,
}: {
  title: string;
  subtitle: string;
  icon: string;
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <Card
      className={cn(
        'p-5 space-y-4 border-border transition-colors',
        accent && 'border-accent/30 bg-accent/[0.02]',
      )}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl text-accent font-mono">{icon}</span>
        <div className="space-y-0.5 flex-1">
          <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
            {subtitle}
          </p>
        </div>
      </div>
      {children}
    </Card>
  );
}

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
