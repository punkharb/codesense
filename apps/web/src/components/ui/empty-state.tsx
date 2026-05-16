import type { ReactNode } from 'react';

interface Props {
  title: string;
  body?: string;
  action?: ReactNode;
  illustration?: ReactNode;
}

export function EmptyState({ title, body, action, illustration }: Props) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line-2)] bg-[var(--color-bg-1)] p-10 flex flex-col items-center text-center gap-4">
      {illustration}
      <div className="flex flex-col gap-1">
        <div className="text-[var(--color-fg-1)] font-medium text-[15px]">{title}</div>
        {body && (
          <div className="text-[13px] text-[var(--color-fg-3)] max-w-[44ch]">{body}</div>
        )}
      </div>
      {action}
    </div>
  );
}
