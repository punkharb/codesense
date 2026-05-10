import type { Language } from '@codesense/shared';
import { cn } from '@/lib/utils';

const LANGS: { value: Language; label: string }[] = [
  { value: 'typescript', label: 'TS' },
  { value: 'javascript', label: 'JS' },
  { value: 'python', label: 'PY' },
  { value: 'java', label: 'JAVA' },
];

interface Props {
  value: Language;
  onChange: (v: Language) => void;
  size?: 'sm' | 'md';
  disabled?: boolean;
}

export function LanguagePicker({ value, onChange, size = 'md', disabled = false }: Props) {
  return (
    <div className="inline-flex border border-border rounded-sm overflow-hidden">
      {LANGS.map((l) => (
        <button
          key={l.value}
          type="button"
          disabled={disabled}
          onClick={() => onChange(l.value)}
          className={cn(
            'font-mono transition-colors',
            size === 'sm' ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs',
            value === l.value
              ? 'bg-accent/15 text-accent'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/40',
            disabled && 'opacity-50 cursor-not-allowed',
          )}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
