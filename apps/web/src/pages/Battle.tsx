import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import {
  Brackets,
  Check,
  ChevronLeft,
  Code as CodeIcon,
  Copy,
  EyeOff,
  Send,
  Swords,
} from 'lucide-react';
import type { BattleTestsFailingDetails, Language } from '@codesense/shared';
import { useBattle, useJoinBattle, useSubmitBattle } from '@/hooks/use-battles';
import { useSubmitShortcut } from '@/hooks/use-shortcut';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { CodeEditor } from '@/components/CodeEditor';
import { BattleTimer } from '@/components/BattleTimer';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/chips';
import { Avatar } from '@/components/ui/avatar';
import { Difficulty as DifficultyMarker } from '@/components/ui/difficulty';
import { LiveDot } from '@/components/ui/live-dot';
import { QRCode } from '@/components/ui/qr-code';
import { DesktopOnlyGate } from '@/components/ui/desktop-only-gate';
import { showToast } from '@/components/Toast';
import { getSessionId } from '@/lib/session';
import { ApiRequestError } from '@/lib/api';

function difficultyToLevel(d: string | number): 1 | 2 | 3 | 4 | 5 {
  if (typeof d === 'number') return Math.max(1, Math.min(5, d)) as 1 | 2 | 3 | 4 | 5;
  const lower = d.toLowerCase();
  if (lower === 'easy') return 1;
  if (lower === 'medium') return 3;
  if (lower === 'hard') return 4;
  return 3;
}

function useIsNarrow(bp = 880) {
  const [m, setM] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < bp : false,
  );
  useEffect(() => {
    const on = () => setM(window.innerWidth < bp);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [bp]);
  return m;
}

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
  const [copied, setCopied] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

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
  const canSubmit =
    !!me && !submitted && !expired && !submit.isPending && code.trim().length > 0;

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

  const isNarrow = useIsNarrow();
  if (isNarrow) return <DesktopOnlyGate feature="Battle live" />;

  if (battleQuery.isLoading) {
    return (
      <div className="grid lg:grid-cols-2 gap-6 p-6">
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
    setCopied(true);
    showToast('Invite link copied');
    setTimeout(() => setCopied(false), 1800);
  };

  const inLobby = battle.status === 'open' && !battle.opponent;

  return (
    <div className="h-[calc(100vh-49px)] lg:h-screen flex flex-col bg-[var(--color-bg-1)]">
      {/* Top arena bar */}
      <div className="h-14 border-b border-[var(--color-line-2)] bg-[var(--color-bg-1)] grid grid-cols-[1fr_auto_1fr] items-center px-5">
        {/* Me */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/dashboard"
            className="text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)] inline-flex items-center gap-1.5 text-[12px] font-mono shrink-0"
          >
            <ChevronLeft size={12} />
          </Link>
          <Avatar name={me?.displayName ?? 'you'} size={32} online />
          <div className="flex flex-col min-w-0">
            <span className="text-[13px] font-medium text-[var(--color-fg-1)] truncate">
              {me?.displayName ?? 'you'}
              <span className="text-[var(--color-fg-3)] font-mono text-[11px] ml-1">YOU</span>
            </span>
            <span className="font-mono text-[11px] text-[var(--color-fg-3)]">{language}</span>
          </div>
          <div className="ml-2">
            <BattleTimer
              startedAt={me?.startedAt ?? null}
              submittedAt={me?.submittedAt ?? null}
              budgetMs={battle.perPlayerBudgetMs}
              label="your time"
            />
          </div>
        </div>

        {/* Center */}
        <div className="flex flex-col items-center gap-1 px-8">
          <LiveDot
            tone={inLobby ? 'warn' : 'success'}
            label={inLobby ? 'Waiting · lobby' : `Live · ${problem.title}`}
          />
          <span className="font-mono text-[10px] text-[var(--color-fg-3)] uppercase tracking-[0.16em]">
            match #{battle.id.slice(0, 10)}
          </span>
        </div>

        {/* Opponent */}
        <div className="flex items-center gap-3 justify-end min-w-0">
          {them ? (
            <>
              <BattleTimer
                startedAt={them.startedAt ?? null}
                submittedAt={them.submittedAt ?? null}
                budgetMs={battle.perPlayerBudgetMs}
                label="opp"
              />
              <div className="flex flex-col items-end min-w-0">
                <span className="text-[13px] font-medium text-[var(--color-fg-1)] inline-flex items-center gap-2 truncate">
                  {them.submittedAt && (
                    <Pill tone="accent" className="!h-5 !text-[10px] !px-1.5">
                      <Check size={9} /> Submitted
                    </Pill>
                  )}
                  {them.displayName ?? (isHost ? 'opponent' : 'host')}
                </span>
                <span className="font-mono text-[11px] text-[var(--color-fg-3)]">
                  {them.submittedAt ? 'locked' : 'in match'}
                </span>
              </div>
              <Avatar
                name={them.displayName ?? 'opp'}
                size={32}
                online={!them.submittedAt}
              />
            </>
          ) : (
            <Button
              onClick={copyInvite}
              variant={copied ? 'outline' : 'default'}
              size="sm"
              aria-label="Copy invite link"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied invite link' : 'Copy invite link'}
            </Button>
          )}
        </div>
      </div>

      {/* Lobby panel */}
      {inLobby && (
        <div className="border-b border-[var(--color-line-2)] bg-[var(--color-bg-2)] px-5 py-4">
          <div className="max-w-[1200px] mx-auto grid lg:grid-cols-[1fr_auto] gap-5 items-center">
            <div className="flex items-center gap-4">
              <div className="rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-bg-1)] p-2 inline-flex items-center justify-center">
                <QRCode value={inviteUrl} size={80} />
              </div>
              <div className="flex flex-col gap-2">
                <div className="text-[11px] uppercase tracking-[0.16em] font-mono text-[var(--color-fg-3)]">
                  Invite
                </div>
                <div className="flex flex-col sm:flex-row items-stretch gap-2">
                  <div className="flex items-center gap-2 px-3 h-9 rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-bg-1)] font-mono text-[12.5px] text-[var(--color-fg-1)] max-w-[420px]">
                    <Brackets size={12} className="text-[var(--color-fg-3)] shrink-0" />
                    <span className="truncate">{inviteUrl}</span>
                  </div>
                  <Button
                    onClick={copyInvite}
                    variant={copied ? 'outline' : 'default'}
                    size="sm"
                    aria-label="Copy invite link"
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    {copied ? 'Copied invite link' : 'Copy invite link'}
                  </Button>
                </div>
                <span className="text-[11px] text-[var(--color-fg-3)] font-mono">
                  Share — opponent claims it on first open.
                </span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Pill tone="warn">
                <Swords size={11} /> Waiting
              </Pill>
              <span className="text-[11px] font-mono text-[var(--color-fg-3)]">
                Editor unlocks now — opponent joins live.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Editor area */}
      <div className="flex-1 grid grid-cols-[340px_1fr] min-h-0">
        {/* Problem panel */}
        <aside className="border-r border-[var(--color-line-2)] bg-[var(--color-bg-1)] overflow-y-auto">
          <div className="p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Pill tone="ghost">PROBLEM</Pill>
              <DifficultyMarker level={difficultyToLevel(problem.difficulty)} />
            </div>
            <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[var(--color-fg-1)]">
              {problem.title}
            </h2>
            <div className="text-[13px] text-[var(--color-fg-2)] leading-[1.55] whitespace-pre-wrap">
              {problem.description}
            </div>

            {problem.examples.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="text-[11px] uppercase tracking-[0.16em] font-mono text-[var(--color-fg-3)]">
                  Examples
                </div>
                <ul className="flex flex-col gap-2">
                  {problem.examples.map((e, i) => (
                    <li
                      key={i}
                      className="rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-3 font-mono text-[12px]"
                    >
                      <div className="text-[var(--color-fg-3)]">in</div>
                      <div className="text-[var(--color-fg-1)] mb-1 break-all">{e.input}</div>
                      <div className="text-[var(--color-fg-3)]">out</div>
                      <div className="text-[var(--color-success)] break-all">{e.output}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {problem.visibleTestCases.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="text-[11px] uppercase tracking-[0.16em] font-mono text-[var(--color-fg-3)]">
                  Tests
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-3 font-mono text-[12px] flex flex-col gap-1">
                  {problem.visibleTestCases.map((t) => (
                    <div key={t.id} className="text-[var(--color-fg-2)] break-all">
                      {problem.functionName}({JSON.stringify(t.input).slice(1, -1)}) →{' '}
                      <span className="text-[var(--color-success)]">
                        {JSON.stringify(t.expected)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Editor */}
        <main className="flex flex-col min-w-0 min-h-0 relative">
          <div className="border-b border-[var(--color-line-2)] bg-[var(--color-bg-1)] flex items-center justify-between pl-2 pr-3">
            <div className="flex items-end">
              <div className="h-9 px-3 text-[12.5px] font-mono inline-flex items-center gap-2 border-b-2 border-[var(--color-accent)] text-[var(--color-fg-1)] bg-[var(--color-bg-2)]">
                <CodeIcon size={11} />
                {fileFor(language)}
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)]" />
              </div>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--color-fg-3)]">
              <LanguagePicker
                value={language}
                onChange={setLanguage}
                size="sm"
                disabled={submitted || expired}
              />
              <span className="inline-flex items-center gap-1.5">
                <EyeOff size={11} />
                opponent's code is hidden until submit
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0 relative bg-[var(--color-bg-1)]">
            <div className="absolute inset-0">
              <CodeEditor
                value={code}
                onChange={setCode}
                language={language}
                height="fill"
                readOnly={submitted || expired}
              />
            </div>
            {submitted && (
              <div className="absolute inset-0 bg-[var(--color-bg-1)]/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 pointer-events-none">
                <span className="font-mono text-[12px] text-[var(--color-fg-2)] uppercase tracking-[0.16em]">
                  panel locked · waiting on opponent
                </span>
              </div>
            )}
          </div>

          {submit.isError && (
            <div className="border-t border-[var(--color-line-2)] bg-[var(--color-bg-1)] p-3">
              <BattleSubmitError
                error={submit.error}
                functionName={problem.functionName}
              />
            </div>
          )}

          {/* Submit footer */}
          <div className="h-12 border-t border-[var(--color-line-2)] bg-[var(--color-bg-1)] px-5 flex items-center justify-between">
            <div className="flex items-center gap-4 text-[12px] font-mono text-[var(--color-fg-3)]">
              {submitted && them && !them.submittedAt && (
                <span>
                  {them.displayName ?? 'opponent'} has{' '}
                  {Math.max(0, Math.floor(them.remainingMs / 1000))}s left
                </span>
              )}
              {!submitted && <span>⌘/Ctrl + ↵ to submit & lock</span>}
              {expired && <span className="text-[var(--color-danger)]">time expired</span>}
            </div>
            <div className="flex items-center gap-2">
              {!showSubmitConfirm ? (
                <Button
                  onClick={() => setShowSubmitConfirm(true)}
                  disabled={!canSubmit}
                  size="default"
                >
                  <Send size={12} />
                  {submitted
                    ? 'Submitted'
                    : expired
                      ? 'Time expired'
                      : 'Submit & lock'}
                </Button>
              ) : (
                <div className="inline-flex items-center gap-2 pl-3 pr-1 h-9 rounded-[var(--radius-md)] border border-[var(--color-warn)]/40 bg-[var(--color-warn-soft)]">
                  <span className="text-[12px] text-[var(--color-warn)] font-medium">
                    Lock submission?
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowSubmitConfirm(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setShowSubmitConfirm(false);
                      onSubmit();
                    }}
                  >
                    Confirm
                  </Button>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function fileFor(lang: Language): string {
  switch (lang) {
    case 'typescript':
      return 'solution.ts';
    case 'javascript':
      return 'solution.js';
    case 'python':
      return 'solution.py';
    case 'java':
      return 'Solution.java';
    default:
      return `solution.${lang}`;
  }
}

function BattleSubmitError({
  error,
  functionName,
}: {
  error: unknown;
  functionName: string;
}) {
  if (error instanceof ApiRequestError && error.status === 422 && error.details) {
    const d = error.details as BattleTestsFailingDetails;
    const visibleFails = d.visibleResults.filter((r) => !r.passed);
    const visibleFailCount = visibleFails.length;
    const hiddenFailCount = Math.max(0, d.failed - visibleFailCount);
    return (
      <div className="rounded-[var(--radius-md)] border border-[var(--color-danger)]/40 bg-[var(--color-danger-soft)] p-3 flex flex-col gap-2">
        <div className="text-[12px] font-mono text-[var(--color-danger)]">
          {d.compileError
            ? 'Code did not compile — fix and try again'
            : `Tests failing: ${d.failed}/${d.total}. Battle requires all tests to pass before lock-in.`}
        </div>
        {d.compileError && (
          <pre className="text-[11px] font-mono whitespace-pre-wrap text-[var(--color-danger)]/90">
            {d.compileError}
          </pre>
        )}
        {visibleFails.length > 0 && (
          <div className="flex flex-col gap-1 font-mono text-[11px]">
            <div className="text-[var(--color-fg-3)] uppercase tracking-wider text-[10px]">
              Visible failures
            </div>
            {visibleFails.map((r) => (
              <div key={r.testId} className="flex flex-col gap-0.5">
                <div className="text-[var(--color-danger)]">
                  ✗ {r.testId}: {functionName}(…)
                </div>
                {r.error ? (
                  <div className="ml-3 text-[var(--color-danger)]/80">error: {r.error}</div>
                ) : (
                  <div className="ml-3 text-[var(--color-danger)]/80">
                    expected {JSON.stringify(r.expected)} · got {JSON.stringify(r.actual)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {hiddenFailCount > 0 && (
          <div className="text-[11px] font-mono text-[var(--color-fg-3)]">
            Plus {hiddenFailCount} hidden test{hiddenFailCount === 1 ? '' : 's'} failing.
          </div>
        )}
      </div>
    );
  }
  return <ErrorBanner error={error as Error} />;
}
