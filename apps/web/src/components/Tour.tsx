import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics';

const STORAGE_KEY = 'codesense.tourSeen';

interface Step {
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    title: 'Write your solution',
    body: 'The editor on the left is where you code. Pick a language at the top — TypeScript, JavaScript, Python, or Java. Starter code adapts automatically.',
  },
  {
    title: 'Run vs Submit',
    body: 'Run executes against the visible test cases for fast feedback. Submit runs the hidden suite plus AI scoring — that is the one that lands in your history.',
  },
  {
    title: 'You get a quality score',
    body: 'Five dimensions weighted: correctness (50%), complexity (15%), readability (10%), edge cases (15%), idiomatic (10%). Plus problem-specific rubric insights for bonus points.',
  },
];

export function Tour() {
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem(STORAGE_KEY)) return;
    setOpen(true);
  }, []);

  if (!open) return null;
  const current = STEPS[step];
  if (!current) return null;
  const last = step === STEPS.length - 1;

  const dismiss = (completed: boolean) => {
    localStorage.setItem(STORAGE_KEY, '1');
    trackEvent(completed ? 'tour_seen' : 'tour_dismissed');
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
    >
      <div className="w-full max-w-md rounded-md border border-border bg-card shadow-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground">
            Quick tour · {step + 1} / {STEPS.length}
          </span>
          <button
            onClick={() => dismiss(false)}
            className="text-xs font-mono text-muted-foreground hover:text-foreground"
            aria-label="Dismiss tour"
          >
            skip
          </button>
        </div>
        <h2 id="tour-title" className="text-xl font-semibold tracking-tight">
          {current.title}
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{current.body}</p>
        <div className="flex items-center justify-between pt-2">
          <div className="flex gap-1">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={
                  'h-1 w-8 rounded-full transition-colors ' +
                  (i === step ? 'bg-accent' : 'bg-border')
                }
              />
            ))}
          </div>
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="outline" size="sm" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            {last ? (
              <Button size="sm" onClick={() => dismiss(true)}>
                Got it
              </Button>
            ) : (
              <Button size="sm" onClick={() => setStep(step + 1)}>
                Next
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
