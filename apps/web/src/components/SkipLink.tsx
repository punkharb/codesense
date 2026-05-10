export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only fixed top-2 left-2 z-50 bg-accent text-accent-foreground px-3 py-2 rounded-sm font-mono text-xs"
    >
      Skip to content
    </a>
  );
}
