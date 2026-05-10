import { useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { useCurated } from '@/hooks/use-problems';
import { useHistory } from '@/hooks/use-submissions';
import { useDisplayName } from '@/hooks/use-display-name';
import { useMe, useSignOut } from '@/hooks/use-me';
import { setDisplayName } from '@/lib/session';
import { DifficultyBadge } from './DifficultyBadge';
import { ScoreBadge } from './ScoreBadge';
import { SignInModal } from './auth/SignInModal';
import { cn } from '@/lib/utils';

export function Sidebar() {
  const curated = useCurated();
  const history = useHistory();
  const me = useMe();
  const loc = useLocation();

  const user = me.data?.user ?? null;

  return (
    <aside className="w-64 shrink-0 border-r border-border bg-card/40 flex flex-col">
      <div className="px-4 py-4 border-b border-border space-y-2">
        <Link to="/dashboard" className="font-mono text-base font-semibold tracking-tight block">
          codesense
        </Link>
        {user ? <SignedInBlock user={user} /> : <NameEditor />}
      </div>

      <div className="px-2 py-3 border-b border-border space-y-1">
        <NavLink to="/dashboard" current={loc.pathname === '/dashboard'} label="Dashboard" />
        <NavLink to="/daily" current={loc.pathname === '/daily'} label="Daily" />
        <NavLink to="/leaderboard" current={loc.pathname === '/leaderboard'} label="Leaderboard" />
        <NavLink
          to="/history"
          current={loc.pathname === '/history'}
          label="History"
          badge={history.data?.length}
        />
        {user && (
          <NavLink
            to="/u/$slug"
            current={loc.pathname === `/u/${user.slug}`}
            label="My profile"
            params={{ slug: user.slug }}
          />
        )}
        {user && (
          <NavLink
            to="/settings/billing"
            current={loc.pathname === '/settings/billing'}
            label="Billing"
          />
        )}
      </div>

      <div className="px-3 pt-3 pb-1 text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
        Curated
      </div>
      <ul className="px-2 pb-3 space-y-0.5 flex-1 overflow-y-auto">
        {curated.data?.map((p) => {
          const path = `/play/curated/${p.id}`;
          const active = loc.pathname === path;
          return (
            <li key={p.id}>
              <Link
                to="/play/$source/$problemId"
                params={{ source: 'curated', problemId: p.id }}
                className={cn(
                  'block px-2 py-1.5 rounded-sm transition-colors text-sm',
                  active
                    ? 'bg-accent/10 text-accent'
                    : 'text-foreground hover:bg-muted/40 hover:text-foreground',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{p.title}</span>
                  <DifficultyBadge value={p.difficulty} />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {history.data && history.data.length > 0 && (
        <div className="border-t border-border px-3 py-3 space-y-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
            Recent
          </div>
          <ul className="space-y-1.5">
            {history.data.slice(0, 3).map((s) => (
              <li key={s.id}>
                <Link
                  to="/result/$submissionId"
                  params={{ submissionId: s.id }}
                  className="flex items-center gap-2 text-xs hover:text-accent group"
                >
                  <ScoreBadge score={s.qualityScore} />
                  <span className="truncate text-muted-foreground group-hover:text-foreground">
                    {s.problemTitle}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

function SignedInBlock({
  user,
}: {
  user: { displayName: string | null; slug: string; plan: 'free' | 'pro'; email: string };
}) {
  const signOut = useSignOut();
  return (
    <div className="space-y-1.5">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
        signed in
      </div>
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/u/$slug"
          params={{ slug: user.slug }}
          className="text-sm font-mono truncate hover:text-accent"
          title={user.email}
        >
          {user.displayName ?? user.slug}
        </Link>
        <span
          className={cn(
            'text-[10px] font-mono px-1.5 py-0.5 rounded-sm border',
            user.plan === 'pro'
              ? 'border-accent/40 text-accent bg-accent/10'
              : 'border-border text-muted-foreground',
          )}
        >
          {user.plan}
        </span>
      </div>
      <button
        onClick={() => signOut.mutate()}
        className="text-[10px] font-mono text-muted-foreground hover:text-foreground"
      >
        sign out
      </button>
    </div>
  );
}

function NameEditor() {
  const name = useDisplayName();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [signIn, setSignIn] = useState(false);

  if (editing) {
    return (
      <div className="space-y-1.5">
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && draft.trim()) {
              setDisplayName(draft.trim());
              setEditing(false);
            }
            if (e.key === 'Escape') setEditing(false);
          }}
          maxLength={30}
          placeholder="display name"
          className="w-full bg-background border border-border rounded-sm px-2 py-1 font-mono text-xs focus:outline-none focus:border-accent"
        />
        <div className="flex gap-1.5">
          <button
            onClick={() => {
              if (draft.trim()) setDisplayName(draft.trim());
              setEditing(false);
            }}
            className="text-[10px] font-mono text-accent hover:underline"
          >
            save
          </button>
          <button
            onClick={() => setEditing(false)}
            className="text-[10px] font-mono text-muted-foreground hover:text-foreground"
          >
            cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <button
        onClick={() => {
          setDraft(name ?? '');
          setEditing(true);
        }}
        className="block text-left group w-full"
        title="Edit display name"
      >
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
          you · anonymous
        </div>
        <div className="text-sm font-mono group-hover:text-accent transition-colors truncate">
          {name ?? '(no name)'}
        </div>
      </button>
      <button
        onClick={() => setSignIn(true)}
        className="text-[10px] font-mono text-accent hover:underline"
      >
        sign in →
      </button>
      {signIn && <SignInModal onClose={() => setSignIn(false)} />}
    </div>
  );
}

function NavLink({
  to,
  label,
  current,
  badge,
  params,
}: {
  to: string;
  label: string;
  current: boolean;
  badge?: number;
  params?: Record<string, string>;
}) {
  return (
    <Link
      to={to}
      params={params}
      className={cn(
        'flex items-center justify-between px-2 py-1.5 rounded-sm text-sm font-medium transition-colors',
        current
          ? 'bg-accent/10 text-accent'
          : 'text-muted-foreground hover:text-foreground hover:bg-muted/40',
      )}
    >
      <span>{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded-sm">{badge}</span>
      )}
    </Link>
  );
}
