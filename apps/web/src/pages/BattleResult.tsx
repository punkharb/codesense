import { Link, useParams } from '@tanstack/react-router';
import { useBattle } from '@/hooks/use-battles';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { ScoreBadge } from '@/components/ScoreBadge';
import { CodeEditor } from '@/components/CodeEditor';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ShareCard } from '@/components/ShareCard';

export function BattleResult() {
  const { battleId } = useParams({ from: '/_app/battle/$battleId/result' });
  const query = useBattle(battleId, false);

  if (query.isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (query.isError) {
    return <ErrorBanner error={query.error} retry={() => query.refetch()} />;
  }

  const data = query.data;
  if (!data) return null;
  const { battle, hostSubmission, opponentSubmission, isHost, winner } = data;

  if (battle.status !== 'complete') {
    return (
      <div className="max-w-3xl space-y-3">
        <p className="text-sm text-muted-foreground">Battle not yet complete.</p>
        <Link to="/battle/$battleId" params={{ battleId }}>
          <Button variant="outline">Back to battle</Button>
        </Link>
      </div>
    );
  }

  const myWon = (isHost && winner === 'host') || (!isHost && winner === 'opponent');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
        <Link to="/dashboard" className="hover:text-foreground">
          dashboard
        </Link>
        <span>/</span>
        <span>battle</span>
        <span>/</span>
        <span>result</span>
      </div>

      <Card
        className={cn(
          'p-6 border-border',
          myWon
            ? 'border-emerald-500/40'
            : winner === 'draw'
              ? 'border-accent/40'
              : 'border-destructive/40',
        )}
      >
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
          battle result
        </div>
        <h1 className="text-3xl font-semibold tracking-tight mt-1">
          {winner === 'draw' ? 'Draw.' : myWon ? 'You won.' : 'You lost.'}
        </h1>
        <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              {battle.host.displayName ?? 'host'} {isHost && '(you)'}
            </div>
            <div className="flex items-center gap-2">
              <ScoreBadge score={battle.hostScore ?? 0} />
              <span className="text-xs font-mono text-muted-foreground">
                {hostSubmission?.serverResults.passed ?? 0} /{' '}
                {(hostSubmission?.serverResults.passed ?? 0) +
                  (hostSubmission?.serverResults.failed ?? 0)}{' '}
                tests
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              {battle.opponent?.displayName ?? 'opponent'} {!isHost && '(you)'}
            </div>
            <div className="flex items-center gap-2">
              <ScoreBadge score={battle.opponentScore ?? 0} />
              <span className="text-xs font-mono text-muted-foreground">
                {opponentSubmission?.serverResults.passed ?? 0} /{' '}
                {(opponentSubmission?.serverResults.passed ?? 0) +
                  (opponentSubmission?.serverResults.failed ?? 0)}{' '}
                tests
              </span>
            </div>
          </div>
        </div>
      </Card>

      {hostSubmission && opponentSubmission && (
        <section className="grid lg:grid-cols-2 gap-4">
          <Card className="p-4 space-y-3 border-border">
            <h2 className="text-lg font-semibold tracking-tight">
              {battle.host.displayName ?? 'Host'}
            </h2>
            <CodeEditor
              value={hostSubmission.code}
              language={hostSubmission.language}
              height={320}
              readOnly
            />
            <p className="text-sm text-muted-foreground">{hostSubmission.feedback}</p>
          </Card>
          <Card className="p-4 space-y-3 border-border">
            <h2 className="text-lg font-semibold tracking-tight">
              {battle.opponent?.displayName ?? 'Opponent'}
            </h2>
            <CodeEditor
              value={opponentSubmission.code}
              language={opponentSubmission.language}
              height={320}
              readOnly
            />
            <p className="text-sm text-muted-foreground">{opponentSubmission.feedback}</p>
          </Card>
        </section>
      )}

      <ShareCard
        title={`Battle · ${battle.id.slice(0, 8)}`}
        shareUrl={
          typeof window !== 'undefined'
            ? `${window.location.origin}/battle/${battle.id}/result`
            : ''
        }
        ogUrl={`/api/og/battle/${battle.id}`}
      />

      <div className="flex gap-3 pt-2">
        <Link to="/dashboard">
          <Button variant="outline">Back to dashboard</Button>
        </Link>
        <Link to="/history">
          <Button variant="outline">History</Button>
        </Link>
      </div>
    </div>
  );
}
