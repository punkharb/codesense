import { useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import {
  ChevronRight,
  Code as CodeIcon,
  Eye,
  History,
  Layers,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { useBattle } from '@/hooks/use-battles';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { CodeEditor } from '@/components/CodeEditor';
import { CodeDiffViewer } from '@/components/CodeDiffViewer';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/chips';
import { Avatar } from '@/components/ui/avatar';
import { SectionHeader } from '@/components/ui/section-header';
import { Segmented } from '@/components/ui/segmented';
import { ShareCard } from '@/components/ShareCard';
import { cn } from '@/lib/utils';

type CodeViewMode = 'raw' | 'diff';

const DIM_MAX = {
  correctness: 50,
  complexity: 15,
  readability: 10,
  edgeCases: 15,
  idiomatic: 10,
};

export function BattleResult() {
  const { battleId } = useParams({ from: '/_app/battle/$battleId/result' });
  const query = useBattle(battleId, false);
  const [codeView, setCodeView] = useState<CodeViewMode>('raw');

  if (query.isLoading) return <Skeleton className="h-96 w-full" />;
  if (query.isError) return <ErrorBanner error={query.error} retry={() => query.refetch()} />;

  const data = query.data;
  if (!data) return null;
  const { battle, hostSubmission, opponentSubmission, isHost, winner } = data;

  if (battle.status !== 'complete') {
    return (
      <div className="max-w-3xl flex flex-col gap-3">
        <p className="text-[13px] text-[var(--color-fg-3)]">Battle not yet complete.</p>
        <Link to="/battle/$battleId" params={{ battleId }}>
          <Button variant="outline">Back to battle</Button>
        </Link>
      </div>
    );
  }

  const myWon = (isHost && winner === 'host') || (!isHost && winner === 'opponent');
  const myScore = isHost ? (battle.hostScore ?? 0) : (battle.opponentScore ?? 0);
  const oppScore = isHost ? (battle.opponentScore ?? 0) : (battle.hostScore ?? 0);
  const margin = Math.abs(myScore - oppScore);

  const mySubmission = isHost ? hostSubmission : opponentSubmission;
  const oppSubmission = isHost ? opponentSubmission : hostSubmission;
  const myName = (isHost ? battle.host.displayName : battle.opponent?.displayName) ?? 'you';
  const oppName = (isHost ? battle.opponent?.displayName : battle.host.displayName) ?? 'opponent';

  return (
    <div className="max-w-[1320px] mx-auto flex flex-col gap-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[12px] font-mono text-[var(--color-fg-3)]">
        <Link to="/dashboard" className="hover:text-[var(--color-fg-1)]">
          dashboard
        </Link>
        <ChevronRight size={11} />
        <span>battle</span>
        <ChevronRight size={11} />
        <span className="text-[var(--color-fg-1)]">result</span>
      </div>

      {/* Winner banner */}
      <WinnerBanner
        won={myWon}
        draw={winner === 'draw'}
        winner={winner === 'draw' ? null : myWon ? myName : oppName}
        margin={margin}
      />

      {/* Side-by-side scoreboard */}
      <div className="grid lg:grid-cols-[1fr_auto_1fr] gap-5 items-stretch">
        <BattlePlayerScore
          name={myName}
          self
          total={myScore}
          breakdown={mySubmission?.qualityBreakdown}
          winner={myWon}
          lang={mySubmission?.language}
          align="left"
        />
        <div className="hidden lg:flex flex-col items-center justify-center px-2 gap-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[var(--color-fg-3)]">
            final
          </span>
          <div className="font-mono numeric text-[40px] tracking-[-0.02em] text-[var(--color-fg-1)]">
            {myScore}
            <span className="text-[var(--color-fg-3)] mx-2">·</span>
            {oppScore}
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-fg-3)]">
            {margin} pt margin
          </span>
        </div>
        <BattlePlayerScore
          name={oppName}
          total={oppScore}
          breakdown={oppSubmission?.qualityBreakdown}
          winner={!myWon && winner !== 'draw'}
          lang={oppSubmission?.language}
          align="right"
        />
      </div>

      {/* Per-dimension comparison */}
      {mySubmission && oppSubmission && (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-6 flex flex-col gap-5">
          <SectionHeader
            eyebrow={
              <>
                <Layers size={11} /> Head to head
              </>
            }
            title="Per-dimension comparison"
          />
          <div className="flex flex-col gap-4">
            {(
              [
                [
                  'Correctness',
                  mySubmission.qualityBreakdown.correctness,
                  oppSubmission.qualityBreakdown.correctness,
                  DIM_MAX.correctness,
                ],
                [
                  'Complexity',
                  mySubmission.qualityBreakdown.complexity,
                  oppSubmission.qualityBreakdown.complexity,
                  DIM_MAX.complexity,
                ],
                [
                  'Readability',
                  mySubmission.qualityBreakdown.readability,
                  oppSubmission.qualityBreakdown.readability,
                  DIM_MAX.readability,
                ],
                [
                  'Edge cases',
                  mySubmission.qualityBreakdown.edgeCases,
                  oppSubmission.qualityBreakdown.edgeCases,
                  DIM_MAX.edgeCases,
                ],
                [
                  'Idiomatic',
                  mySubmission.qualityBreakdown.idiomatic,
                  oppSubmission.qualityBreakdown.idiomatic,
                  DIM_MAX.idiomatic,
                ],
              ] as Array<[string, number, number, number]>
            ).map(([label, me, opp, max]) => (
              <DuelBar key={label} label={label} me={me} opp={opp} max={max} won={me > opp} />
            ))}
          </div>
        </div>
      )}

      {/* Code reveal */}
      {hostSubmission && opponentSubmission && (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-[var(--color-line-1)] flex items-center justify-between gap-3 flex-wrap">
            <SectionHeader
              eyebrow={
                <>
                  <CodeIcon size={11} /> Code reveal
                </>
              }
              title=" "
            />
            <div className="flex items-center gap-3">
              <Segmented
                options={[
                  { value: 'raw', label: 'View raw' },
                  { value: 'diff', label: 'View diff' },
                ]}
                value={codeView}
                onChange={(v) => setCodeView(v as CodeViewMode)}
              />
              <Pill tone="success">
                <Eye size={11} /> Both panels unlocked
              </Pill>
            </div>
          </div>
          {codeView === 'raw' ? (
            <div className="grid lg:grid-cols-2 gap-px bg-[var(--color-line-1)]">
              <div className="bg-[var(--color-bg-2)] flex flex-col">
                <div className="px-4 py-2.5 border-b border-[var(--color-line-1)] flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-fg-3)] inline-flex items-center gap-2">
                    <Avatar name={myName} size={16} /> {myName} · {mySubmission?.language}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-[12px] numeric',
                      myWon ? 'text-[var(--color-accent)]' : 'text-[var(--color-fg-2)]',
                    )}
                  >
                    {myScore}
                  </span>
                </div>
                <div className="p-3">
                  <CodeEditor
                    value={mySubmission?.code ?? ''}
                    language={mySubmission?.language ?? 'typescript'}
                    height={360}
                    readOnly
                  />
                </div>
                {mySubmission?.feedback && (
                  <p className="px-4 pb-4 text-[12.5px] text-[var(--color-fg-3)] leading-[1.55]">
                    {mySubmission.feedback}
                  </p>
                )}
              </div>
              <div className="bg-[var(--color-bg-2)] flex flex-col">
                <div className="px-4 py-2.5 border-b border-[var(--color-line-1)] flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-fg-3)] inline-flex items-center gap-2">
                    <Avatar name={oppName} size={16} /> {oppName} · {oppSubmission?.language}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-[12px] numeric',
                      !myWon && winner !== 'draw'
                        ? 'text-[var(--color-accent)]'
                        : 'text-[var(--color-fg-2)]',
                    )}
                  >
                    {oppScore}
                  </span>
                </div>
                <div className="p-3">
                  <CodeEditor
                    value={oppSubmission?.code ?? ''}
                    language={oppSubmission?.language ?? 'typescript'}
                    height={360}
                    readOnly
                  />
                </div>
                {oppSubmission?.feedback && (
                  <p className="px-4 pb-4 text-[12.5px] text-[var(--color-fg-3)] leading-[1.55]">
                    {oppSubmission.feedback}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="grid grid-cols-2 gap-px bg-[var(--color-line-1)]">
                <div className="bg-[var(--color-bg-2)] px-4 py-2.5 flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-fg-3)] inline-flex items-center gap-2">
                    <Avatar name={myName} size={16} /> {myName} · {mySubmission?.language}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-[12px] numeric',
                      myWon ? 'text-[var(--color-accent)]' : 'text-[var(--color-fg-2)]',
                    )}
                  >
                    {myScore}
                  </span>
                </div>
                <div className="bg-[var(--color-bg-2)] px-4 py-2.5 flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-fg-3)] inline-flex items-center gap-2">
                    <Avatar name={oppName} size={16} /> {oppName} · {oppSubmission?.language}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-[12px] numeric',
                      !myWon && winner !== 'draw'
                        ? 'text-[var(--color-accent)]'
                        : 'text-[var(--color-fg-2)]',
                    )}
                  >
                    {oppScore}
                  </span>
                </div>
              </div>
              <div className="border-t border-[var(--color-line-1)] p-3 bg-[var(--color-bg-2)]">
                <CodeDiffViewer
                  original={mySubmission?.code ?? ''}
                  modified={oppSubmission?.code ?? ''}
                  language={mySubmission?.language ?? oppSubmission?.language ?? 'typescript'}
                  height={420}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <ShareCard
        title={`Battle · ${battle.id.slice(0, 8)}`}
        shareUrl={
          typeof window !== 'undefined'
            ? `${window.location.origin}/battle/${battle.id}/result`
            : ''
        }
        ogUrl={`/api/og/battle/${battle.id}`}
      />

      {/* Footer */}
      <div className="flex items-center justify-between gap-4 flex-wrap pt-2">
        <div className="flex items-center gap-2 text-[12px] font-mono text-[var(--color-fg-3)]">
          Match #{battle.id.slice(0, 10)}
        </div>
        <div className="flex items-center gap-2">
          <Link to="/history">
            <Button variant="ghost" size="sm">
              <History size={13} />
              View in history
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="outline" size="sm">
              Dashboard
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button size="sm">
              <Swords size={13} />
              New battle
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function WinnerBanner({
  won,
  draw,
  winner,
  margin,
}: {
  won: boolean;
  draw: boolean;
  winner: string | null;
  margin: number;
}) {
  const accent = !draw && won;
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[var(--radius-xl)] border p-7 flex flex-col gap-3',
        accent
          ? 'border-[var(--color-accent)]/60 bg-gradient-to-br from-[var(--color-accent-soft)] to-transparent'
          : 'border-[var(--color-line-3)] bg-[var(--color-bg-2)]',
      )}
    >
      <div
        className="absolute -left-1 top-0 bottom-0 w-1.5"
        style={{ background: accent ? 'var(--color-accent)' : 'var(--color-line-3)' }}
      />
      {accent && (
        <div className="absolute inset-0 pointer-events-none opacity-30">
          <div
            className="absolute top-0 left-0 w-1/3 h-full"
            style={{
              background:
                'linear-gradient(90deg, transparent, var(--color-accent-glow), transparent)',
              animation: 'scan 4s linear infinite',
            }}
          />
        </div>
      )}

      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Pill tone={accent ? 'accent' : draw ? 'info' : 'neutral'}>
            {accent ? (
              <>
                <Trophy size={11} /> Victory
              </>
            ) : draw ? (
              <>
                <Layers size={11} /> Draw
              </>
            ) : (
              <>
                <X size={11} /> Defeat
              </>
            )}
          </Pill>
          <span className="font-mono text-[11px] text-[var(--color-fg-3)] uppercase tracking-[0.16em] truncate">
            match adjudicated · ai judge
          </span>
        </div>
      </div>

      <h1 className="text-[40px] lg:text-[56px] font-semibold tracking-[-0.03em] leading-[1.04] text-[var(--color-fg-1)]">
        {draw ? (
          <>
            <span className="text-[var(--color-fg-1)]">Draw</span>
            <span className="text-[var(--color-fg-3)]"> on quality.</span>
          </>
        ) : (
          <>
            <span className={accent ? 'text-[var(--color-accent)]' : 'text-[var(--color-fg-1)]'}>
              {winner ?? 'Opponent'}
            </span>
            <span className="text-[var(--color-fg-3)]">
              {winner === 'you' ? ' take the match.' : ' takes the match.'}
            </span>
          </>
        )}
      </h1>

      {!draw && (
        <p className="relative text-[13.5px] text-[var(--color-fg-2)] max-w-[60ch]">
          {margin}-pt margin.
        </p>
      )}
    </div>
  );
}

function BattlePlayerScore({
  name,
  self,
  total,
  breakdown,
  winner,
  lang,
  align,
}: {
  name: string;
  self?: boolean;
  total: number;
  breakdown?: {
    correctness: number;
    complexity: number;
    readability: number;
    edgeCases: number;
    idiomatic: number;
  };
  winner: boolean;
  lang?: string;
  align: 'left' | 'right';
}) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] border bg-[var(--color-bg-2)] p-6 flex flex-col gap-4 relative',
        winner ? 'border-[var(--color-accent)]/60' : 'border-[var(--color-line-2)]',
      )}
    >
      {winner && (
        <span className="absolute -top-2 left-6 px-2 h-4 inline-flex items-center text-[10px] uppercase tracking-[0.16em] font-mono bg-[var(--color-accent)] text-[var(--color-accent-ink)] rounded-[var(--radius-xs)]">
          Winner
        </span>
      )}
      <div
        className={cn(
          'flex items-center gap-3',
          align === 'right' && 'lg:flex-row-reverse lg:text-right',
        )}
      >
        <Avatar name={name} size={48} online />
        <div className={cn('flex-1 flex flex-col gap-1', align === 'right' && 'lg:items-end')}>
          <div className="flex items-center gap-2">
            <span className="text-[16px] font-medium text-[var(--color-fg-1)]">{name}</span>
            {self && (
              <Pill tone="ghost" className="!h-5 !text-[10px] !px-1.5">
                YOU
              </Pill>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--color-fg-3)]">
            {lang && <span>{lang}</span>}
          </div>
        </div>
        <div
          className={cn(
            'font-mono numeric text-[40px] font-medium tracking-[-0.02em]',
            winner ? 'text-[var(--color-accent)]' : 'text-[var(--color-fg-1)]',
          )}
        >
          {total}
        </div>
      </div>
      {breakdown && (
        <div className="grid grid-cols-5 gap-2 pt-2 border-t border-[var(--color-line-1)]">
          {(
            [
              ['correct', breakdown.correctness, DIM_MAX.correctness],
              ['compl', breakdown.complexity, DIM_MAX.complexity],
              ['readab', breakdown.readability, DIM_MAX.readability],
              ['edges', breakdown.edgeCases, DIM_MAX.edgeCases],
              ['idiom', breakdown.idiomatic, DIM_MAX.idiomatic],
            ] as Array<[string, number, number]>
          ).map(([label, v, max]) => (
            <div key={label} className="flex flex-col gap-1.5">
              <div className="h-1 rounded-full bg-[var(--color-bg-1)] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(v / max) * 100}%`,
                    background: winner ? 'var(--color-accent)' : 'var(--color-fg-2)',
                  }}
                />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="font-mono numeric text-[12px] text-[var(--color-fg-1)]">
                  {v}
                  <span className="text-[var(--color-fg-3)]">/{max}</span>
                </span>
                <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--color-fg-3)] font-mono">
                  {label}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DuelBar({
  label,
  me,
  opp,
  max,
  won,
}: {
  label: string;
  me: number;
  opp: number;
  max: number;
  won: boolean;
}) {
  const mePct = (me / max) * 100;
  const oppPct = (opp / max) * 100;
  return (
    <div className="grid grid-cols-[64px_1fr_120px_1fr_64px] gap-3 items-center w-full">
      <span
        className={cn(
          'font-mono numeric text-[14px] text-right',
          won ? 'text-[var(--color-accent)] font-medium' : 'text-[var(--color-fg-1)]',
        )}
      >
        {me}
        <span className="text-[var(--color-fg-3)]">/{max}</span>
      </span>
      <div className="h-2 rounded-full bg-[var(--color-bg-1)] border border-[var(--color-line-1)] overflow-hidden">
        <div
          className="h-full rounded-r-full ml-auto"
          style={{
            width: `${mePct}%`,
            background: won ? 'var(--color-accent)' : 'var(--color-fg-3)',
            marginLeft: `${100 - mePct}%`,
          }}
        />
      </div>
      <span
        className="text-center text-[11px] uppercase tracking-[0.14em] font-mono text-[var(--color-fg-3)]"
        style={{ width: '120px' }}
      >
        {label}
      </span>
      <div className="h-2 rounded-full bg-[var(--color-bg-1)] border border-[var(--color-line-1)] overflow-hidden">
        <div
          className="h-full rounded-r-full"
          style={{
            width: `${oppPct}%`,
            background: !won ? 'var(--color-accent)' : 'var(--color-fg-3)',
          }}
        />
      </div>
      <span
        className={cn(
          'font-mono numeric text-[14px]',
          !won ? 'text-[var(--color-accent)] font-medium' : 'text-[var(--color-fg-1)]',
        )}
      >
        {opp}
        <span className="text-[var(--color-fg-3)]">/{max}</span>
      </span>
    </div>
  );
}
