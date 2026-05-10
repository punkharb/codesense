interface Props {
  error: unknown;
  retry?: () => void;
}

export function ErrorBanner({ error, retry }: Props) {
  const message = error instanceof Error ? error.message : 'Something went wrong';
  return (
    <div className="border border-destructive/40 bg-destructive/10 text-destructive rounded-sm px-4 py-3 text-sm flex items-center justify-between">
      <span>{message}</span>
      {retry && (
        <button onClick={retry} className="font-mono text-xs underline hover:no-underline">
          retry
        </button>
      )}
    </div>
  );
}
