import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { ChevronLeft, Code as CodeIcon, Send, Sparkles } from 'lucide-react';
import type { Language, ProblemSource } from '@codesense/shared';
import {
  useCuratedProblem,
  useGeneratedProblem,
  useTranslateStarter,
} from '@/hooks/use-problems';
import { useSubmit } from '@/hooks/use-submissions';
import { useSubmitShortcut } from '@/hooks/use-shortcut';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { CodeEditor } from '@/components/CodeEditor';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Button } from '@/components/ui/button';
import { Difficulty as DifficultyMarker } from '@/components/ui/difficulty';
import { Tag } from '@/components/ui/chips';
import { DesktopOnlyGate } from '@/components/ui/desktop-only-gate';
import { Tour } from '@/components/Tour';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const fmtTime = (s: number): string => {
  const m = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, '0');
  return `${String(m).padStart(2, '0')}:${ss}`;
};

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

export function Play() {
  const params = useParams({ from: '/_app/play/$source/$problemId' });
  const source = params.source as ProblemSource;
  const navigate = useNavigate();

  const curatedQ = useCuratedProblem(source === 'curated' ? params.problemId : '');
  const generatedQ = useGeneratedProblem(source === 'generated' ? params.problemId : '');
  const query = source === 'curated' ? curatedQ : generatedQ;
  const submit = useSubmit();
  const translate = useTranslateStarter();

  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<Language>('typescript');
  const [elapsed, setElapsed] = useState(0);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    const id = query.data?.id;
    if (!query.data || !id) return;
    if (loadedFor.current === id) return;
    loadedFor.current = id;
    setCode(query.data.starterCode);
    setLanguage(query.data.language);
    setElapsed(0);
    trackEvent('started_problem', { problemId: id, source });
  }, [query.data, source]);

  useEffect(() => {
    if (!query.data) return;
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [query.data]);

  const onLanguageChange = (next: Language) => {
    if (next === language) return;
    if (!query.data) return;
    setLanguage(next);
    const fixed = query.data.startersByLang?.[next];
    if (fixed) {
      setCode(fixed);
      return;
    }
    translate.mutate(
      { problemId: query.data.id, problemSource: source, targetLanguage: next },
      { onSuccess: (res) => setCode(res.code) },
    );
  };

  const onSubmit = useCallback(() => {
    if (!query.data || !code.trim() || submit.isPending) return;
    submit.mutate(
      { problemId: query.data.id, problemSource: source, code, language },
      {
        onSuccess: (sub) => {
          navigate({ to: '/result/$submissionId', params: { submissionId: sub.id } });
        },
      },
    );
  }, [query.data, code, language, source, submit, navigate]);

  useSubmitShortcut(onSubmit, !!query.data && !submit.isPending);

  const isNarrow = useIsNarrow();
  if (isNarrow) return <DesktopOnlyGate feature="The Monaco editor" />;

  if (query.isLoading) {
    return (
      <div className="grid lg:grid-cols-2 gap-6 p-6">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (query.isError) return <ErrorBanner error={query.error} retry={() => query.refetch()} />;

  const problem = query.data;
  if (!problem) return null;

  return (
    <div className="h-[calc(100vh-49px)] lg:h-screen flex flex-col bg-[var(--color-bg-1)]">
      <Tour />

      {/* Top strip */}
      <div className="border-b border-[var(--color-line-2)] bg-[var(--color-bg-1)] px-5 py-3 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/dashboard"
            className="text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)] inline-flex items-center gap-1.5 text-[12px] font-mono"
          >
            <ChevronLeft size={12} /> dashboard
          </Link>
          <div className="h-4 w-px bg-[var(--color-line-2)]" />
          <span className="text-[14px] font-medium text-[var(--color-fg-1)] truncate">
            {problem.title}
          </span>
          <DifficultyMarker level={difficultyToLevel(problem.difficulty)} />
        </div>
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-2 h-7 px-2.5 rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] text-[12px] font-mono text-[var(--color-fg-2)] numeric">
            <span className="relative inline-flex w-1.5 h-1.5">
              <span
                className="absolute inset-0 rounded-full bg-[var(--color-success)]"
                style={{ animation: 'pulse-dot 1.4s ease-in-out infinite' }}
              />
            </span>
            <span className="text-[10px] uppercase tracking-[0.16em] opacity-70 font-sans">
              time
            </span>
            <span className="font-medium">{fmtTime(elapsed)}</span>
          </div>
          <LanguagePicker
            value={language}
            onChange={onLanguageChange}
            size="sm"
            disabled={translate.isPending}
          />
          <Button onClick={onSubmit} disabled={submit.isPending || !code.trim()}>
            <Send size={12} />
            {submit.isPending ? 'Scoring…' : 'Submit'}
          </Button>
        </div>
      </div>

      {/* Main split */}
      <div className="flex-1 grid grid-cols-[380px_1fr] min-h-0">
        {/* Problem panel */}
        <aside className="border-r border-[var(--color-line-2)] bg-[var(--color-bg-1)] overflow-y-auto">
          <div className="p-5 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-1.5 h-5 rounded-[var(--radius-xs)] text-[10px] font-mono uppercase tracking-wider text-[var(--color-fg-3)] bg-[var(--color-bg-3)] border border-[var(--color-line-2)]">
                  Problem
                </span>
                <span className="text-[11px] font-mono text-[var(--color-fg-3)]">
                  #{problem.id.slice(0, 8)}
                </span>
              </div>
              <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--color-fg-1)]">
                {problem.title}
              </h2>
              <div className="flex items-center gap-3 text-[12px] font-mono text-[var(--color-fg-3)]">
                <span>{problem.language}</span>
                <span>·</span>
                <span>
                  {problem.visibleTestCases.length} visible · {problem.hiddenTestCount} hidden
                </span>
              </div>
            </div>

            {problem.tags && problem.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {problem.tags.map((t) => (
                  <Tag key={t}>{t}</Tag>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 text-[13.5px] text-[var(--color-fg-2)] leading-[1.6] whitespace-pre-wrap">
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
                      className="rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-3 font-mono text-[12px] flex flex-col gap-0.5"
                    >
                      <span className="text-[var(--color-fg-3)]">in</span>
                      <span className="text-[var(--color-fg-1)] mb-1 break-all">{e.input}</span>
                      <span className="text-[var(--color-fg-3)]">out</span>
                      <span className="text-[var(--color-success)] break-all">{e.output}</span>
                      {e.explanation && (
                        <span className="text-[var(--color-fg-3)] italic mt-1">
                          {e.explanation}
                        </span>
                      )}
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
                <div className="rounded-[var(--radius-md)] border border-[var(--color-line-2)] bg-[var(--color-bg-2)] p-3 font-mono text-[12px] flex flex-col gap-1.5">
                  {problem.visibleTestCases.map((t) => (
                    <div key={t.id} className="flex flex-col gap-0.5">
                      <div className="text-[var(--color-fg-2)] break-all">
                        <span className="text-[var(--color-fg-3)]">{t.id}: </span>
                        {problem.functionName}({JSON.stringify(t.input).slice(1, -1)})
                      </div>
                      <div className="ml-4 text-[var(--color-fg-3)]">
                        → <span className="text-[var(--color-success)]">{JSON.stringify(t.expected)}</span>
                        {t.description && (
                          <span className="ml-2 italic">({t.description})</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-[var(--radius-md)] border border-[var(--color-info)]/30 bg-[var(--color-info-soft)] p-3 flex gap-3 text-[12.5px] text-[var(--color-info)]">
              <Sparkles size={14} className="mt-0.5 shrink-0" />
              <div>
                Submission runs all{' '}
                {problem.visibleTestCases.length + problem.hiddenTestCount} tests + AI
                scoring across 5 dimensions.
              </div>
            </div>
          </div>
        </aside>

        {/* Editor + footer */}
        <main className="flex flex-col min-w-0 min-h-0">
          <div className="border-b border-[var(--color-line-2)] bg-[var(--color-bg-1)] flex items-center justify-between pl-2 pr-3">
            <div className="flex items-end">
              <div
                className={cn(
                  'h-9 px-3 text-[12.5px] font-mono inline-flex items-center gap-2 border-b-2 border-[var(--color-accent)] text-[var(--color-fg-1)] bg-[var(--color-bg-2)]',
                )}
              >
                <CodeIcon size={11} />
                {fileFor(language)}
                {translate.isPending ? (
                  <span className="ml-1 text-[10px] text-[var(--color-fg-3)]">
                    translating…
                  </span>
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)]" />
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--color-fg-3)]">
              <span>UTF-8</span>
              <span>·</span>
              <span>{language}</span>
              <span>·</span>
              <span>⌘/Ctrl + ↵ submit</span>
            </div>
          </div>

          <div className="flex-1 min-h-0 relative bg-[var(--color-bg-1)]">
            <div className="absolute inset-0">
              <CodeEditor value={code} onChange={setCode} language={language} height="fill" />
            </div>
          </div>

          {submit.isError && (
            <div className="border-t border-[var(--color-line-2)] bg-[var(--color-bg-1)] p-3">
              <ErrorBanner error={submit.error} />
            </div>
          )}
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
