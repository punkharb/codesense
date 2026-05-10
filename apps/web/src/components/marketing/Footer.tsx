import { Link } from '@tanstack/react-router';

export function Footer() {
  return (
    <footer className="border-t border-border mt-12">
      <div className="max-w-5xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-muted-foreground">
        <span>codesense · the code judge</span>
        <div className="flex gap-4">
          <Link to="/docs/scoring" className="hover:text-foreground transition-colors">
            scoring
          </Link>
          <Link to="/dashboard" className="hover:text-foreground transition-colors">
            arena
          </Link>
        </div>
      </div>
    </footer>
  );
}
