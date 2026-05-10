import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import type { Language, ProblemSource } from '@codesense/shared';
import { useCuratedProblem, useGeneratedProblem, useTranslateStarter } from '@/hooks/use-problems';
import { useSubmit } from '@/hooks/use-submissions';
import { useSubmitShortcut } from '@/hooks/use-shortcut';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { DifficultyBadge } from '@/components/DifficultyBadge';
import { CodeEditor } from '@/components/CodeEditor';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tour } from '@/components/Tour';
import { trackEvent } from '@/lib/analytics';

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
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    const id = query.data?.id;
    if (!query.data || !id) return;
    if (loadedFor.current === id) return;
    loadedFor.current = id;
    setCode(query.data.starterCode);
    setLanguage(query.data.language);
    trackEvent('started_problem', { problemId: id, source });
  }, [query.data, source]);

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
      {
        problemId: query.data.id,
        problemSource: source,
        code,
        language,
      },
      {
        onSuccess: (sub) => {
          navigate({ to: '/result/$submissionId', params: { submissionId: sub.id } });
        },
      },
    );
  }, [query.data, code, language, source, submit, navigate]);

  useSubmitShortcut(onSubmit, !!query.data && !submit.isPending);

  if (query.isLoading) {
    return (
      <div className="grid lg:grid-cols-2 gap-6">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (query.isError) {
    return <ErrorBanner error={query.error} retry={() => query.refetch()} />;
  }

  const problem = query.data;
  if (!problem) return null;

  return (
    <div className="space-y-4">
      <Tour />
      <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
        <Link to="/dashboard" className="hover:text-foreground">
          dashboard
        </Link>
        <span>/</span>
        <span>{source}</span>
        <span>/</span>
        <span className="text-foreground truncate max-w-md">{problem.title}</span>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6">
        <div className="space-y-5">
          <header className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-semibold tracking-tight">{problem.title}</h1>
              <DifficultyBadge value={problem.difficulty} />
            </div>
            {problem.tags && problem.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 text-[10px] font-mono text-muted-foreground">
                {problem.tags.map((t) => (
                  <span key={t} className="px-1.5 py-0.5 border border-border rounded-sm">
                    {t}
                  </span>
                ))}
              </div>
            )}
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
              <ul className="space-y-2">
                {problem.examples.map((e, i) => (
                  <li
                    key={i}
                    className="bg-muted/40 border border-border rounded-sm p-3 font-mono text-xs space-y-1"
                  >
                    <div>
                      <span className="text-muted-foreground">in:</span> {e.input}
                    </div>
                    <div>
                      <span className="text-muted-foreground">out:</span> {e.output}
                    </div>
                    {e.explanation && (
                      <div className="text-muted-foreground italic">{e.explanation}</div>
                    )}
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
              <Card className="p-3 font-mono text-xs space-y-1.5 border-border">
                {problem.visibleTestCases.map((t) => (
                  <div key={t.id} className="space-y-0.5">
                    <div className="flex gap-2 flex-wrap">
                      <span className="text-muted-foreground">{t.id}:</span>
                      <span className="break-all">
                        {problem.functionName}({JSON.stringify(t.input).slice(1, -1)})
                      </span>
                    </div>
                    <div className="ml-6 text-muted-foreground">
                      → {JSON.stringify(t.expected)}
                      {t.description && <span className="ml-2 italic">({t.description})</span>}
                    </div>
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
                onChange={onLanguageChange}
                size="sm"
                disabled={translate.isPending}
              />
              {translate.isPending && (
                <span className="text-[10px] font-mono text-muted-foreground animate-pulse">
                  translating starter…
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono text-muted-foreground">
              ⌘/Ctrl + Enter to submit
            </span>
          </div>
          <CodeEditor value={code} onChange={setCode} language={language} height={520} />
          {submit.isError && <ErrorBanner error={submit.error} />}
          <div className="flex items-center gap-3">
            <Button onClick={onSubmit} disabled={submit.isPending || !code.trim()} size="lg">
              {submit.isPending ? 'Running tests + scoring…' : 'Submit'}
            </Button>
            <span className="text-xs text-muted-foreground font-mono">
              {submit.isPending
                ? 'AI may take ~20s with real provider'
                : `runs all ${problem.visibleTestCases.length + problem.hiddenTestCount} tests on submit`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
