import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useEloLeaderboard, useLeaderboard } from '@/hooks/use-leaderboard';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/Skeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import type { Language } from '@codesense/shared';
import { cn } from '@/lib/utils';

type Tab = 'quality' | 'elo';
type Window = '7d' | '30d' | 'all';

export function Leaderboard() {
  const [tab, setTab] = useState<Tab>('quality');
  const [lang, setLang] = useState<Language | undefined>(undefined);
  const [window, setWindow] = useState<Window>('30d');
  const quality = useLeaderboard({ lang, window });
  const elo = useEloLeaderboard();

  return (
    <div className="space-y-6 max-w-4xl">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Leaderboard</h1>
        <p className="text-sm text-muted-foreground">
          Quality rank: total quality points in window. ELO rank: battle rating, K=24.
        </p>
      </header>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex gap-1.5 mr-3">
          {(['quality', 'elo'] as Tab[]).map((t) => (
            <Button
              key={t}
              variant={tab === t ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTab(t)}
            >
              {t === 'quality' ? 'Quality' : 'ELO'}
            </Button>
          ))}
        </div>
        {tab === 'quality' && (
          <>
            <div className="flex gap-1.5">
              {(['7d', '30d', 'all'] as Window[]).map((w) => (
                <Button
                  key={w}
                  variant={window === w ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setWindow(w)}
                  className="font-mono"
                >
                  {w}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2 ml-2">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                lang
              </span>
              <Button
                variant={lang === undefined ? 'default' : 'outline'}
                size="sm"
                onClick={() => setLang(undefined)}
                className="font-mono"
              >
                all
              </Button>
              <LanguagePicker value={lang ?? 'typescript'} onChange={(l) => setLang(l)} size="sm" />
            </div>
          </>
        )}
      </div>

      {tab === 'quality' ? (
        quality.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : quality.isError ? (
          <ErrorBanner error={quality.error} retry={() => quality.refetch()} />
        ) : (
          <Table>
            <Header columns={['#', 'player', 'plan', 'ELO', 'quality', 'avg', 'subs']} />
            <tbody>
              {quality.data?.entries.map((row) => (
                <tr
                  key={row.userId}
                  className="border-t border-border hover:bg-muted/40 transition-colors"
                >
                  <Td className="font-mono text-muted-foreground">{row.rank}</Td>
                  <Td>
                    <Link to="/u/$slug" params={{ slug: row.slug }} className="hover:text-accent">
                      {row.displayName}
                    </Link>
                  </Td>
                  <Td>
                    <Pill on={row.plan === 'pro'}>{row.plan}</Pill>
                  </Td>
                  <Td className="font-mono tabular-nums">{row.eloRating}</Td>
                  <Td className="font-mono tabular-nums text-foreground">{row.totalQuality}</Td>
                  <Td className="font-mono tabular-nums">{row.avgScore}</Td>
                  <Td className="font-mono tabular-nums">{row.submissions}</Td>
                </tr>
              ))}
              {quality.data?.entries.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-muted-foreground text-sm">
                    No data in this window.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        )
      ) : elo.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : elo.isError ? (
        <ErrorBanner error={elo.error} retry={() => elo.refetch()} />
      ) : (
        <Table>
          <Header columns={['#', 'player', 'plan', 'ELO', 'peak']} />
          <tbody>
            {elo.data?.entries.map((row) => (
              <tr
                key={row.userId}
                className="border-t border-border hover:bg-muted/40 transition-colors"
              >
                <Td className="font-mono text-muted-foreground">{row.rank}</Td>
                <Td>
                  <Link to="/u/$slug" params={{ slug: row.slug }} className="hover:text-accent">
                    {row.displayName}
                  </Link>
                </Td>
                <Td>
                  <Pill on={row.plan === 'pro'}>{row.plan}</Pill>
                </Td>
                <Td className="font-mono tabular-nums">{row.eloRating}</Td>
                <Td className="font-mono tabular-nums text-muted-foreground">{row.peakElo}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

function Table({ children }: { children: React.ReactNode }) {
  return (
    <Card className="p-0 border-border overflow-hidden">
      <table className="w-full text-sm">{children}</table>
    </Card>
  );
}

function Header({ columns }: { columns: string[] }) {
  return (
    <thead className="bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
      <tr>
        {columns.map((c) => (
          <th key={c} className="text-left px-3 py-2">
            {c}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn('px-3 py-2', className)}>{children}</td>;
}

function Pill({ children, on }: { children: React.ReactNode; on: boolean }) {
  return (
    <span
      className={cn(
        'text-[10px] font-mono px-1.5 py-0.5 rounded-sm border',
        on ? 'border-accent/40 text-accent bg-accent/10' : 'border-border text-muted-foreground',
      )}
    >
      {children}
    </span>
  );
}
