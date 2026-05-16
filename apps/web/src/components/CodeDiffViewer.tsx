import { lazy, Suspense } from 'react';
import { Skeleton } from './Skeleton';
import { CODEBATTLE_THEME, MONACO_OPTIONS, defineCodebattleDarkTheme } from '@/lib/monaco-theme';

const DiffEditor = lazy(() =>
  import('@monaco-editor/react').then((m) => ({ default: m.DiffEditor })),
);

interface Props {
  original: string;
  modified: string;
  language?: string;
  height?: number | 'fill';
}

export function CodeDiffViewer({
  original,
  modified,
  language = 'typescript',
  height = 360,
}: Props) {
  const fill = height === 'fill';
  const sizeStyle = fill ? { height: '100%', width: '100%' } : { height };
  return (
    <Suspense
      fallback={<Skeleton className="w-full" style={fill ? { height: '100%' } : { height }} />}
    >
      <div
        style={sizeStyle}
        className={
          fill
            ? 'overflow-hidden bg-[var(--color-bg-1)] h-full w-full'
            : 'border border-[var(--color-line-2)] rounded-[var(--radius-md)] overflow-hidden bg-[var(--color-bg-1)]'
        }
      >
        <DiffEditor
          original={original}
          modified={modified}
          language={mapLanguage(language)}
          theme={CODEBATTLE_THEME}
          beforeMount={(monaco) => defineCodebattleDarkTheme(monaco)}
          options={{
            ...MONACO_OPTIONS,
            readOnly: true,
            originalEditable: false,
            renderLineHighlight: 'none',
            lineNumbers: 'on',
            renderSideBySide: true,
            renderOverviewRuler: false,
            ignoreTrimWhitespace: false,
          }}
        />
      </div>
    </Suspense>
  );
}

function mapLanguage(lang: string): string {
  const lower = lang.toLowerCase();
  if (lower === 'ts' || lower === 'typescript') return 'typescript';
  if (lower === 'js' || lower === 'javascript') return 'javascript';
  if (lower === 'py' || lower === 'python') return 'python';
  if (lower === 'java') return 'java';
  return lower;
}
