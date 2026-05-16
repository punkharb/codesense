import { lazy, Suspense } from 'react';
import { Skeleton } from './Skeleton';
import { CODEBATTLE_THEME, MONACO_OPTIONS, defineCodebattleDarkTheme } from '@/lib/monaco-theme';

const Editor = lazy(() => import('@monaco-editor/react').then((m) => ({ default: m.Editor })));

interface Props {
  value: string;
  onChange?: (value: string) => void;
  language?: string;
  height?: number | 'fill';
  readOnly?: boolean;
}

export function CodeEditor({
  value,
  onChange,
  language = 'typescript',
  height = 360,
  readOnly = false,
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
        <Editor
          value={value}
          onChange={(v) => onChange?.(v ?? '')}
          language={mapLanguage(language)}
          theme={CODEBATTLE_THEME}
          beforeMount={(monaco) => defineCodebattleDarkTheme(monaco)}
          options={{
            ...MONACO_OPTIONS,
            readOnly,
            renderLineHighlight: readOnly ? 'none' : MONACO_OPTIONS.renderLineHighlight,
            lineNumbers: 'on',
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
