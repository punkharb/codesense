import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowUpRight,
  ChevronRight,
  Code,
  Flame,
  History,
  Sparkles,
  Swords,
  Target,
  Trophy,
} from 'lucide-react';
import type { Difficulty, Language } from '@codesense/shared';
import { useCurated, useGenerateProblem } from '@/hooks/use-problems';
import { useCreateBattle } from '@/hooks/use-battles';
import { useHistory } from '@/hooks/use-submissions';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Button } from '@/components/ui/button';
import { Pill, Tag, Kbd } from '@/components/ui/chips';
import { Difficulty as DifficultyMarker } from '@/components/ui/difficulty';
import { SectionHeader } from '@/components/ui/section-header';
import { isQuotaError, UpgradeBanner } from '@/components/UpgradePrompt';
import { cn } from '@/lib/utils';
import type { SubmissionListItem } from '@codesense/shared';

export function Home() {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [theme, setTheme] = useState('');
  const [genLanguage, setGenLanguage] = useState<Language>('typescript');
  const [battleLanguage] = useState<Language>('typescript');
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

  const recent = (history.data ?? []).slice(0, 4);
  const totalProblems = curated.data?.length ?? 0;
  const yourBest = history.data?.reduce((acc, s) => Math.max(acc, s.qualityScore), 0) ?? 0;
  const totalRuns = history.data?.length ?? 0;

  return (
    <div className="relative overflow-hidden -mx-6 lg:-mx-8 -my-6 px-6 lg:px-10 py-8 lg:py-12">
      {/* Background grid */}
      <div className="pointer-events-none absolute inset-0 bg-grid bg-grid-fade opacity-50" />
      {/* Drifting accent orbs */}
      <div
        className="pointer-events-none absolute -top-32 -left-32 w-[520px] h-[520px] rounded-full opacity-[0.18]"
        style={{
          background: 'radial-gradient(circle, var(--color-accent) 0%, transparent 60%)',
          animation: 'home-orb-a 22s ease-in-out infinite',
        }}
      />
      <div
        className="pointer-events-none absolute top-[280px] -right-40 w-[460px] h-[460px] rounded-full opacity-[0.10]"
        style={{
          background: 'radial-gradient(circle, var(--color-info) 0%, transparent 65%)',
          animation: 'home-orb-b 28s ease-in-out infinite',
        }}
      />

      <div className="relative max-w-[1280px] mx-auto flex flex-col gap-10 lg:gap-14">
        {/* Hero */}
        <header className="flex items-start">
          <div className="flex flex-col gap-6 stagger max-w-[820px]">
            <div className="flex items-center gap-2 rise-in">
              <Pill tone="ghost">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-fg-3)]" /> v0.4 —
                pre-release
              </Pill>
              <Pill tone="accent">
                <Flame size={10} /> ai-graded
              </Pill>
            </div>

            <h1 className="text-[44px] lg:text-[68px] font-semibold leading-[0.96] tracking-[-0.035em] text-[var(--color-fg-1)] rise-in">
              Write code.
              <br />
              <span className="text-[var(--color-fg-3)]">Get </span>
              <TypedWord words={['judged.', 'scored.', 'ranked.', 'destroyed.']} />
            </h1>

            <p className="text-[15px] text-[var(--color-fg-2)] max-w-[52ch] rise-in">
              Solo training against an AI judge across five dimensions, or async 1v1 battles where
              the AI calls the winner.
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-1 rise-in">
              <Button
                onClick={onGenerate}
                disabled={generate.isPending}
                size="lg"
                className="font-medium"
              >
                <Sparkles size={14} />
                {generate.isPending ? 'Generating…' : 'Generate a problem'}
              </Button>
              <Button
                onClick={onCreateBattle}
                disabled={createBattle.isPending}
                size="lg"
                variant="outline"
              >
                <Swords size={14} />
                {createBattle.isPending ? 'Creating…' : 'Start battle'}
              </Button>
              <div className="hidden md:flex items-center gap-1.5 ml-3 text-[12px] text-[var(--color-fg-3)] font-mono">
                <Kbd>⌘</Kbd>
                <Kbd>K</Kbd> command bar
              </div>
            </div>

            {/* Stat strip */}
            <div className="grid grid-cols-3 gap-0 mt-4 border-t border-[var(--color-line-1)] pt-4 rise-in">
              <HoverStat label="curated" value={totalProblems} />
              <HoverStat label="runs" value={totalRuns} accent />
              <HoverStat label="your best" value={yourBest} suffix="/100" />
            </div>
          </div>
        </header>

        <style>{`
          @keyframes home-orb-a {
            0%, 100% { transform: translate(0, 0) scale(1); }
            50%      { transform: translate(40px, 30px) scale(1.08); }
          }
          @keyframes home-orb-b {
            0%, 100% { transform: translate(0, 0) scale(1); }
            50%      { transform: translate(-30px, -40px) scale(1.05); }
          }
          .hover-stat { transition: transform var(--duration-base) var(--ease-out); }
          .hover-stat:hover { transform: translateY(-2px); }
          .hover-stat:hover .hover-stat-bar { transform: scaleX(1); }
          .hover-stat-bar { transform: scaleX(0); transform-origin: left; transition: transform var(--duration-slow) var(--ease-out); }
        `}</style>

        {/* Generation form (collapsed details) */}
        <section className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-5 lg:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-fg-3)] font-mono">
                Configure
              </span>
              <span className="text-[15px] text-[var(--color-fg-1)] font-medium">
                Difficulty, theme, language
              </span>
            </div>
            <span className="text-[12px] text-[var(--color-fg-3)] font-mono">
              applies to generate + battle
            </span>
          </div>
          <div className="grid lg:grid-cols-[auto_1fr_auto] gap-3 items-stretch">
            <div className="flex gap-1.5">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={cn(
                    'h-9 px-3.5 rounded-[var(--radius-md)] text-[12px] font-mono uppercase tracking-wider border transition-colors',
                    difficulty === d
                      ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-hi)] border-[var(--color-accent)]/40'
                      : 'bg-[var(--color-bg-2)] text-[var(--color-fg-3)] border-[var(--color-line-2)] hover:border-[var(--color-line-3)] hover:text-[var(--color-fg-1)]',
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="theme — e.g. graphs, dynamic programming (optional)"
              className="h-9 px-3 rounded-[var(--radius-md)] bg-[var(--color-bg-1)] border border-[var(--color-line-2)] text-[13px] text-[var(--color-fg-1)] placeholder:text-[var(--color-fg-4)] focus:border-[var(--color-accent)] focus:outline-none transition-colors"
              maxLength={100}
            />
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--color-fg-3)] font-mono">
                lang
              </span>
              <LanguagePicker value={genLanguage} onChange={setGenLanguage} size="sm" />
            </div>
          </div>
          {generate.isError &&
            (isQuotaError(generate.error) ? (
              <UpgradeBanner error={generate.error} />
            ) : (
              <ErrorBanner error={generate.error} />
            ))}
          {createBattle.isError &&
            (isQuotaError(createBattle.error) ? (
              <UpgradeBanner error={createBattle.error} />
            ) : (
              <ErrorBanner error={createBattle.error} />
            ))}
        </section>

        {/* Mode cards */}
        <section className="grid md:grid-cols-2 gap-5 stagger">
          <ModeCard
            kind="judge"
            title="Judge mode"
            sub="Solo. Pick a curated problem or generate, write a solution, get a per-dimension score and AI feedback."
            stats={[
              { label: 'curated', value: String(totalProblems) },
              { label: 'your best', value: String(yourBest) },
            ]}
            onClick={() => {
              const first = curated.data?.[0];
              if (first) {
                navigate({
                  to: '/play/$source/$problemId',
                  params: { source: 'curated', problemId: first.id },
                });
              }
            }}
          />
          <ModeCard
            kind="battle"
            title="Battle mode"
            sub="Async 1v1. Send an invite link, both submit on a 30-min budget, AI adjudicates."
            stats={[
              { label: 'runs', value: String(totalRuns) },
              { label: 'language', value: battleLanguage.toUpperCase() },
            ]}
            onClick={onCreateBattle}
            accent
          />
        </section>

        {/* How it works */}
        <section className="flex flex-col gap-5">
          <SectionHeader
            eyebrow={
              <>
                <Sparkles size={11} /> How it works
              </>
            }
            title="From keystroke to verdict in three steps."
          />
          <div className="grid md:grid-cols-3 gap-4 stagger">
            {[
              {
                n: '01',
                title: 'Pick or generate a problem',
                body: 'Curated set, tagged by topic and difficulty — or have the AI spin one up to your spec.',
                icon: <Target size={16} />,
              },
              {
                n: '02',
                title: 'Write under the clock',
                body: 'Real Monaco editor, language of your choice, 30-min budget. Run tests inline.',
                icon: <Code size={16} />,
              },
              {
                n: '03',
                title: 'Get a five-dim verdict',
                body: 'Correctness, complexity, readability, edges, idiomatic — with a diff vs. the ideal solution.',
                icon: <Trophy size={16} />,
              },
            ].map((s) => (
              <div
                key={s.n}
                className="rise-in lift relative p-6 rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] hover:border-[var(--color-line-3)] hover:bg-[var(--color-bg-3)]"
              >
                <div className="flex items-center justify-between mb-5">
                  <span className="font-mono text-[11px] tracking-[0.18em] text-[var(--color-fg-3)]">
                    {s.n}
                  </span>
                  <span className="text-[var(--color-accent)]">{s.icon}</span>
                </div>
                <h4 className="text-[15px] font-medium text-[var(--color-fg-1)] mb-1.5 tracking-[-0.01em]">
                  {s.title}
                </h4>
                <p className="text-[12.5px] text-[var(--color-fg-3)] leading-[1.55]">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Curated grid */}
        <section className="flex flex-col gap-4">
          <SectionHeader
            eyebrow={
              <>
                <Target size={11} /> Curated
              </>
            }
            title="Pick your problem"
            sub="Hand-picked, ordered by acceptance."
          />
          {curated.isLoading && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          )}
          {curated.isError && <ErrorBanner error={curated.error} retry={() => curated.refetch()} />}
          {curated.data && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {curated.data.map((p) => (
                <Link
                  key={p.id}
                  to="/play/$source/$problemId"
                  params={{ source: 'curated', problemId: p.id }}
                  className="lift block rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] hover:border-[var(--color-line-3)] hover:bg-[var(--color-bg-3)] p-4 group"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className="font-medium text-[14px] tracking-[-0.01em] text-[var(--color-fg-1)] group-hover:text-[var(--color-accent)] transition-colors line-clamp-2">
                      {p.title}
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="text-[var(--color-fg-3)] group-hover:text-[var(--color-accent)] shrink-0 mt-0.5 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <DifficultyMarker level={difficultyToLevel(p.difficulty)} />
                    {p.tags && p.tags.length > 0 && (
                      <div className="flex items-center gap-1 flex-wrap">
                        {p.tags.slice(0, 2).map((t) => (
                          <Tag key={t}>{t}</Tag>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Recent activity */}
        {recent.length > 0 && (
          <section className="flex flex-col gap-4">
            <SectionHeader
              eyebrow={
                <>
                  <History size={11} /> Recent activity
                </>
              }
              title="Pick up where you left off"
            >
              <Link
                to="/history"
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[var(--radius-sm)] text-[12px] text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)] hover:bg-[var(--color-bg-3)]"
              >
                See all <ChevronRight size={12} />
              </Link>
            </SectionHeader>

            <div className="rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] overflow-hidden">
              <div className="hidden md:grid grid-cols-[140px_1fr_120px_100px_120px_60px] gap-4 px-4 py-2.5 border-b border-[var(--color-line-1)] text-[10px] uppercase tracking-[0.16em] text-[var(--color-fg-3)] font-mono">
                <span>When</span>
                <span>Run</span>
                <span>Lang</span>
                <span>Tests</span>
                <span className="text-right">Score</span>
                <span></span>
              </div>
              {recent.map((r, i) => (
                <RecentRow key={r.id} run={r} last={i === recent.length - 1} />
              ))}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[var(--color-line-1)] text-[12px] text-[var(--color-fg-3)] font-mono">
          <div className="flex items-center gap-4">
            <span>codebattle</span>
            <span>v0.4</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <span
                className="w-1.5 h-1.5 rounded-full bg-[var(--color-success)]"
                style={{ animation: 'pulse-dot 2s infinite' }}
              />
              all systems
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}

interface ModeCardProps {
  kind: 'judge' | 'battle';
  title: string;
  sub: string;
  stats: { label: string; value: string }[];
  onClick: () => void;
  accent?: boolean;
}

function ModeCard({ kind, title, sub, stats, onClick, accent }: ModeCardProps) {
  return (
    <button
      onClick={onClick}
      className="lift group text-left relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-7 hover:border-[var(--color-line-3)] hover:bg-[var(--color-bg-3)]"
    >
      <div
        className={cn(
          'absolute -right-8 -top-8 w-48 h-48 rounded-full opacity-30 group-hover:opacity-60 transition-opacity duration-500',
        )}
        style={{
          background: `radial-gradient(circle, ${accent ? 'var(--color-accent-soft)' : 'var(--color-info-soft)'}, transparent 60%)`,
          animation: 'drift-slow 6s ease-in-out infinite',
        }}
      />

      <div className="relative flex flex-col gap-7">
        <div className="flex items-start justify-between">
          <div
            className={cn(
              'w-10 h-10 rounded-[var(--radius-md)] border bg-[var(--color-bg-1)] inline-flex items-center justify-center transition-colors',
              accent
                ? 'border-[var(--color-accent)]/40 text-[var(--color-accent)] group-hover:bg-[var(--color-accent-soft)]'
                : 'border-[var(--color-line-2)] text-[var(--color-fg-2)] group-hover:text-[var(--color-fg-1)]',
            )}
          >
            {kind === 'judge' ? <Target size={18} /> : <Swords size={18} />}
          </div>
          <ArrowUpRight
            size={18}
            className="text-[var(--color-fg-3)] group-hover:text-[var(--color-accent)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--color-fg-1)]">
            {title}
          </h3>
          <p className="text-[13px] text-[var(--color-fg-3)] max-w-[42ch]">{sub}</p>
        </div>

        <div className="flex items-center gap-8 pt-3 border-t border-[var(--color-line-1)]">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col gap-0.5">
              <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--color-fg-3)] font-mono">
                {s.label}
              </span>
              <span className="font-mono numeric text-[18px] text-[var(--color-fg-1)]">
                {s.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </button>
  );
}

function TypedWord({
  words,
  speed = 90,
  hold = 1400,
}: {
  words: string[];
  speed?: number;
  hold?: number;
}) {
  const [i, setI] = useState(0);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<'type' | 'hold' | 'erase'>('type');
  useEffect(() => {
    const w = words[i] ?? '';
    let t: number | undefined;
    if (phase === 'type') {
      if (text.length < w.length) {
        t = window.setTimeout(() => setText(w.slice(0, text.length + 1)), speed);
      } else {
        t = window.setTimeout(() => setPhase('hold'), hold);
      }
    } else if (phase === 'hold') {
      t = window.setTimeout(() => setPhase('erase'), hold);
    } else {
      if (text.length > 0) {
        t = window.setTimeout(() => setText(text.slice(0, -1)), speed / 2);
      } else {
        setPhase('type');
        setI((i + 1) % words.length);
      }
    }
    return () => {
      if (t !== undefined) clearTimeout(t);
    };
  }, [text, phase, i, words, speed, hold]);
  return (
    <span className="text-[var(--color-accent)]">
      {text}
      <span
        className="inline-block"
        style={{
          width: '0.5ch',
          height: '0.9em',
          background: 'var(--color-accent)',
          verticalAlign: '-0.06em',
          animation: 'caret-type 0.9s steps(1) infinite',
        }}
      />
    </span>
  );
}

function CountUp({
  to,
  duration = 900,
  suffix,
}: {
  to: number;
  duration?: number;
  suffix?: string;
}) {
  const [v, setV] = useState(0);
  const ref = useRef(0);
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(to * eased);
      if (next !== ref.current) {
        ref.current = next;
        setV(next);
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);
  return (
    <span className="numeric">
      {v}
      {suffix && <span className="text-[var(--color-fg-3)] text-[16px]">{suffix}</span>}
    </span>
  );
}

function HoverStat({
  label,
  value,
  suffix,
  accent,
}: {
  label: string;
  value: number;
  suffix?: string;
  accent?: boolean;
}) {
  return (
    <div className="hover-stat group flex flex-col gap-1 pr-6">
      <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-fg-3)] font-mono group-hover:text-[var(--color-fg-2)] transition-colors">
        {label}
      </span>
      <span
        className={cn(
          'font-mono numeric text-[28px] tracking-[-0.02em]',
          accent ? 'text-[var(--color-accent)]' : 'text-[var(--color-fg-1)]',
        )}
      >
        <CountUp to={value} suffix={suffix} />
      </span>
      <span
        className="hover-stat-bar h-[2px] mt-1"
        style={{ background: accent ? 'var(--color-accent)' : 'var(--color-fg-2)' }}
      />
    </div>
  );
}

function RecentRow({ run, last }: { run: SubmissionListItem; last: boolean }) {
  return (
    <Link
      to="/result/$submissionId"
      params={{ submissionId: run.id }}
      className={cn(
        'grid md:grid-cols-[140px_1fr_120px_100px_120px_60px] grid-cols-[1fr_auto] gap-4 px-4 py-3 items-center hover:bg-[var(--color-bg-3)] transition-colors',
        !last && 'border-b border-[var(--color-line-1)]',
      )}
    >
      <div className="hidden md:flex items-center gap-2 text-[12px] text-[var(--color-fg-3)] font-mono">
        {timeAgo(run.createdAt)}
      </div>
      <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-2 min-w-0">
        <Pill tone="ghost" className="!h-5 !text-[10px] !px-1.5">
          <Target size={9} /> Judge
        </Pill>
        <span className="text-[13px] text-[var(--color-fg-1)] truncate">{run.problemTitle}</span>
      </div>
      <div className="hidden md:block text-[12px] text-[var(--color-fg-2)] font-mono">
        {run.language}
      </div>
      <div className="hidden md:block text-[12px] text-[var(--color-fg-3)] font-mono numeric">
        {run.passed}/{run.passed + run.failed}
      </div>
      <div className="flex md:justify-end items-center gap-2">
        <span
          className={cn(
            'font-mono numeric text-[14px]',
            run.qualityScore >= 90
              ? 'text-[var(--color-accent)]'
              : run.qualityScore >= 70
                ? 'text-[var(--color-fg-1)]'
                : 'text-[var(--color-warn)]',
          )}
        >
          {run.qualityScore}
        </span>
      </div>
      <div className="hidden md:flex justify-end text-[var(--color-fg-3)]">
        <ChevronRight size={14} />
      </div>
    </Link>
  );
}

function difficultyToLevel(d: string | number): 1 | 2 | 3 | 4 | 5 {
  if (typeof d === 'number') {
    if (d <= 1) return 1;
    if (d >= 5) return 5;
    return d as 1 | 2 | 3 | 4 | 5;
  }
  const lower = d.toLowerCase();
  if (lower === 'easy') return 1;
  if (lower === 'medium') return 3;
  if (lower === 'hard') return 4;
  if (lower === 'brutal' || lower === 'expert') return 5;
  return 3;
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
