import { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import type { BattleTestsFailingDetails, Language } from '@codesense/shared';
import { useBattle, useJoinBattle, useSubmitBattle } from '@/hooks/use-battles';
import { useSubmitShortcut } from '@/hooks/use-shortcut';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { CodeEditor } from '@/components/CodeEditor';
import { BattleTimer } from '@/components/BattleTimer';
import { DifficultyBadge } from '@/components/DifficultyBadge';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { showToast } from '@/components/Toast';
import { getSessionId } from '@/lib/session';
import { ApiRequestError } from '@/lib/api';

export function Battle() {
  const { battleId } = useParams({ from: '/_app/battle/$battleId' });
  const navigate = useNavigate();
  const sessionId = useMemo(() => getSessionId(), []);

  const battleQuery = useBattle(battleId, 5000);
  const join = useJoinBattle();
  const submit = useSubmitBattle(battleId);

  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<Language>('typescript');
  const [hasJoined, setHasJoined] = useState(false);

  useEffect(() => {
    if (!battleQuery.data) return;
    const b = battleQuery.data.battle;
    const isHost = b.host.sessionId === sessionId;
    const isOpponent = b.opponent?.sessionId === sessionId;
    if (!isHost && !isOpponent && b.status === 'open' && !hasJoined && !join.isPending) {
      setHasJoined(true);
      join.mutate(battleId);
    }
  }, [battleQuery.data, sessionId, battleId, hasJoined, join]);

  useEffect(() => {
    if (battleQuery.data?.problem && !code) {
      setCode(battleQuery.data.problem.starterCode);
      setLanguage(battleQuery.data.problem.language);
    }
  }, [battleQuery.data, code]);

  useEffect(() => {
    if (battleQuery.data?.battle.status === 'complete') {
      navigate({ to: '/battle/$battleId/result', params: { battleId } });
    }
  }, [battleQuery.data, battleId, navigate]);

  const data = battleQuery.data;
  const problem = data?.problem;
  const battle = data?.battle;
  const isHost = data?.isHost ?? false;
  const me = battle ? (isHost ? battle.host : battle.opponent) : null;
  const them = battle ? (isHost ? battle.opponent : battle.host) : null;

  const submitted = me?.submittedAt != null;
  const expired = me ? me.remainingMs <= 0 : false;
  const canSubmit = !!me && !submitted && !expired && !submit.isPending && code.trim().length > 0;

  const onSubmit = useCallback(() => {
    if (!canSubmit || !problem) return;
    submit.mutate(
      { code, language },
      {
        onSuccess: (b) => {
          if (b.status === 'complete') {
            navigate({ to: '/battle/$battleId/result', params: { battleId } });
          }
        },
      },
    );
  }, [canSubmit, code, language, problem, submit, navigate, battleId]);

  useSubmitShortcut(onSubmit, canSubmit);

  if (battleQuery.isLoading) {
    return (
      <div className="grid lg:grid-cols-2 gap-6">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (battleQuery.isError) {
    return <ErrorBanner error={battleQuery.error} retry={() => battleQuery.refetch()} />;
  }

  if (!data || !battle) return null;
  if (!problem) return <ErrorBanner error={new Error('Battle problem missing')} />;

  const inviteUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/battle/${battle.id}` : '';

  const copyInvite = async () => {
    await navigator.clipboard.writeText(inviteUrl);
    showToast('Invite link copied');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
        <Link to="/dashboard" className="hover:text-foreground">
          dashboard
        </Link>
        <span>/</span>
        <span>battle</span>
        <span>/</span>
        <span className="text-foreground truncate">{battle.id.slice(0, 8)}</span>
      </div>

      <Card className="p-4 grid sm:grid-cols-3 gap-4 border-border">
        <BattleTimer
          startedAt={me?.startedAt ?? null}
          submittedAt={me?.submittedAt ?? null}
          budgetMs={battle.perPlayerBudgetMs}
          label={`${me?.displayName ?? 'you'} (you)`}
        />
        <BattleTimer
          startedAt={them?.startedAt ?? null}
          submittedAt={them?.submittedAt ?? null}
          budgetMs={battle.perPlayerBudgetMs}
          label={them?.displayName ?? (isHost ? 'opponent' : 'host')}
        />
        <div className="space-y-1">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
            invite link
          </div>
          {!battle.opponent ? (
            <button
              onClick={copyInvite}
              className="font-mono text-xs text-accent hover:underline truncate max-w-full text-left"
              title="Copy invite link"
            >
              {inviteUrl}
            </button>
          ) : (
            <div className="text-xs font-mono text-emerald-400">opponent joined</div>
          )}
          <div className="text-[10px] font-mono text-muted-foreground">status: {battle.status}</div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6">
        <div className="space-y-5">
          <header className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-semibold tracking-tight">{problem.title}</h1>
              <DifficultyBadge value={problem.difficulty} />
            </div>
          </header>

          <section className="space-y-2">
            <h2 className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              Problem
            </h2>
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{problem.description}</p>
          </section>

          {problem.examples.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                Examples
              </h2>
              <ul className="space-y-1.5">
                {problem.examples.map((e, i) => (
                  <li
                    key={i}
                    className="bg-muted/40 border border-border rounded-sm p-3 font-mono text-xs"
                  >
                    <span className="text-muted-foreground">in:</span> {e.input}{' '}
                    <span className="text-muted-foreground">→</span> {e.output}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {problem.visibleTestCases.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                Tests · {problem.visibleTestCases.length} visible · {problem.hiddenTestCount} hidden
              </h2>
              <Card className="p-3 font-mono text-xs space-y-1 border-border">
                {problem.visibleTestCases.map((t) => (
                  <div key={t.id}>
                    {problem.functionName}({JSON.stringify(t.input).slice(1, -1)}) →{' '}
                    {JSON.stringify(t.expected)}
                  </div>
                ))}
              </Card>
            </section>
          )}
        </div>

        <div className="space-y-3 lg:sticky lg:top-6 self-start">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                Your code
              </h2>
              <LanguagePicker
                value={language}
                onChange={setLanguage}
                size="sm"
                disabled={submitted || expired}
              />
            </div>
            <span className="text-[10px] font-mono text-muted-foreground">
              ⌘/Ctrl + Enter to submit
            </span>
          </div>
          <CodeEditor
            value={code}
            onChange={setCode}
            language={language}
            height={520}
            readOnly={submitted || expired}
          />
          {submit.isError && (
            <BattleSubmitError error={submit.error} functionName={problem.functionName} />
          )}
          <div className="flex items-center gap-3">
            <Button onClick={onSubmit} disabled={!canSubmit} size="lg">
              {submit.isPending
                ? 'Submitting…'
                : submitted
                  ? 'Submitted — waiting on opponent'
                  : expired
                    ? 'Time expired'
                    : 'Submit'}
            </Button>
            {submitted && them && !them.submittedAt && (
              <span className="text-xs font-mono text-muted-foreground">
                {them.displayName ?? 'opponent'} has{' '}
                {Math.max(0, Math.floor(them.remainingMs / 1000))}s left
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function BattleSubmitError({ error, functionName }: { error: unknown; functionName: string }) {
  if (error instanceof ApiRequestError && error.status === 422 && error.details) {
    const d = error.details as BattleTestsFailingDetails;
    const visibleFails = d.visibleResults.filter((r) => !r.passed);
    const visibleFailCount = visibleFails.length;
    const hiddenFailCount = Math.max(0, d.failed - visibleFailCount);
    return (
      <Card className="p-3 border-destructive/50 bg-destructive/10 space-y-2">
        <div className="text-xs font-mono text-destructive">
          {d.compileError
            ? 'Code did not compile — fix and try again'
            : `Tests failing: ${d.failed}/${d.total}. Battle requires all tests to pass before lock-in.`}
        </div>
        {d.compileError && (
          <pre className="text-[11px] font-mono whitespace-pre-wrap text-destructive/90">
            {d.compileError}
          </pre>
        )}
        {visibleFails.length > 0 && (
          <div className="space-y-1 font-mono text-[11px]">
            <div className="text-muted-foreground uppercase tracking-wider text-[10px]">
              Visible failures
            </div>
            {visibleFails.map((r) => (
              <div key={r.testId} className="space-y-0.5">
                <div className="text-destructive">
                  ✗ {r.testId}: {functionName}(…)
                </div>
                {r.error ? (
                  <div className="ml-3 text-destructive/80">error: {r.error}</div>
                ) : (
                  <div className="ml-3 text-destructive/80">
                    expected {JSON.stringify(r.expected)} · got {JSON.stringify(r.actual)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {hiddenFailCount > 0 && (
          <div className="text-[11px] font-mono text-muted-foreground">
            Plus {hiddenFailCount} hidden test{hiddenFailCount === 1 ? '' : 's'} failing.
          </div>
        )}
      </Card>
    );
  }
  return <ErrorBanner error={error as Error} />;
}
