import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';

export function MarketingNav() {
  return (
    <nav className="border-b border-border">
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link to="/" className="font-mono text-sm font-semibold tracking-tight">
          codesense
        </Link>
        <div className="flex items-center gap-1">
          <Link
            to="/docs/scoring"
            className="text-xs font-mono text-muted-foreground hover:text-foreground px-3 py-1.5 transition-colors"
          >
            scoring
          </Link>
          <Link
            to="/pricing"
            className="text-xs font-mono text-muted-foreground hover:text-foreground px-3 py-1.5 transition-colors"
          >
            pricing
          </Link>
          <Link
            to="/dashboard"
            className="text-xs font-mono text-muted-foreground hover:text-foreground px-3 py-1.5 transition-colors"
          >
            arena
          </Link>
          <Button asChild size="sm" className="ml-2">
            <Link to="/dashboard">Try it</Link>
          </Button>
        </div>
      </div>
    </nav>
  );
}
