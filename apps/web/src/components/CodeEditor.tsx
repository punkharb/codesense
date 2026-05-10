import { lazy, Suspense } from 'react';
import { Skeleton } from './Skeleton';

const Editor = lazy(() => import('@monaco-editor/react').then((m) => ({ default: m.Editor })));

interface Props {
  value: string;
  onChange?: (value: string) => void;
  language?: string;
  height?: number;
  readOnly?: boolean;
}

export function CodeEditor({
  value,
  onChange,
  language = 'typescript',
  height = 360,
  readOnly = false,
}: Props) {
  return (
    <Suspense fallback={<Skeleton className="w-full" style={{ height }} />}>
      <div style={{ height }} className="border border-border rounded-sm overflow-hidden">
        <Editor
          value={value}
          onChange={(v) => onChange?.(v ?? '')}
          language={mapLanguage(language)}
          theme="vs-dark"
          options={{
            readOnly,
            minimap: { enabled: false },
            fontFamily: 'JetBrains Mono, Fira Code, monospace',
            fontSize: 13,
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            automaticLayout: true,
            renderLineHighlight: readOnly ? 'none' : 'gutter',
            lineNumbers: 'on',
            tabSize: 2,
            padding: { top: 12, bottom: 12 },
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
