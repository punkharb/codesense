import { useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { History, Home, LogOut, Settings, Swords, Target, Trophy, User } from 'lucide-react';
import { useHistory } from '@/hooks/use-submissions';
import { useDisplayName } from '@/hooks/use-display-name';
import { useMe, useSignOut } from '@/hooks/use-me';
import { setDisplayName } from '@/lib/session';
import { SignInModal } from './auth/SignInModal';
import { CodebattleLogo } from './CommandBar';
import { Kbd } from '@/components/ui/chips';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface Props {
  onOpenCmd: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  group?: string;
  sub?: boolean;
}

export function Sidebar({ onOpenCmd }: Props) {
  const me = useMe();
  const loc = useLocation();
  const user = me.data?.user ?? null;

  const items: NavItem[] = [
    { to: '/dashboard', label: 'Home', icon: <Home size={15} /> },
    { to: '/dashboard', label: 'Judge', icon: <Target size={15} />, group: 'JUDGE' },
    { to: '/daily', label: 'Daily', icon: <Trophy size={15} />, sub: true },
    { to: '/dashboard', label: 'Battle', icon: <Swords size={15} />, group: 'BATTLE' },
    { to: '/leaderboard', label: 'Leaderboard', icon: <Trophy size={15} />, sub: true },
    { to: '/history', label: 'History', icon: <History size={15} />, group: 'ARCHIVE' },
  ];

  return (
    <aside className="w-[220px] shrink-0 hidden lg:flex flex-col border-r border-[var(--color-line-2)] bg-[var(--color-bg-0)]">
      {/* Logo */}
      <div className="h-12 px-4 flex items-center gap-2 border-b border-[var(--color-line-2)]">
        <span className="text-[var(--color-accent)]">
          <CodebattleLogo size={18} />
        </span>
        <span className="font-medium text-[14px] text-[var(--color-fg-1)] tracking-[-0.01em]">
          codebattle
        </span>
        <span className="ml-auto text-[10px] font-mono text-[var(--color-fg-4)] uppercase tracking-[0.16em]">
          v0.4
        </span>
      </div>

      {/* Cmd-K trigger */}
      <button
        onClick={onOpenCmd}
        className="m-3 flex items-center gap-2 h-8 px-2.5 rounded-[var(--radius-md)] bg-[var(--color-bg-2)] border border-[var(--color-line-2)] hover:border-[var(--color-line-3)] text-[12px] text-[var(--color-fg-3)]"
      >
        <SearchIcon />
        <span>Quick jump</span>
        <span className="ml-auto inline-flex items-center gap-1">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <nav className="flex-1 overflow-y-auto px-2 pb-3">
        {items.map((it, i) => {
          const active = loc.pathname === it.to;
          return (
            <div key={`${it.label}-${i}`}>
              {it.group && (
                <div className="mt-4 mb-1 px-2 text-[10px] uppercase tracking-[0.18em] font-mono text-[var(--color-fg-4)]">
                  {it.group}
                </div>
              )}
              <Link
                to={it.to}
                className={cn(
                  'w-full flex items-center gap-2.5 h-8 px-2 rounded-[var(--radius-sm)] text-[13px] transition-colors',
                  it.sub && 'pl-7',
                  active
                    ? 'bg-[var(--color-bg-3)] text-[var(--color-fg-1)]'
                    : 'text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)] hover:bg-[var(--color-bg-2)]',
                )}
              >
                <span className={cn(active ? 'text-[var(--color-accent)]' : '')}>{it.icon}</span>
                <span className="flex-1 text-left">{it.label}</span>
              </Link>
            </div>
          );
        })}

        {user && (
          <>
            <div className="mt-4 mb-1 px-2 text-[10px] uppercase tracking-[0.18em] font-mono text-[var(--color-fg-4)]">
              YOU
            </div>
            <Link
              to="/u/$slug"
              params={{ slug: user.slug }}
              className={cn(
                'w-full flex items-center gap-2.5 h-8 px-2 rounded-[var(--radius-sm)] text-[13px] transition-colors',
                loc.pathname === `/u/${user.slug}`
                  ? 'bg-[var(--color-bg-3)] text-[var(--color-fg-1)]'
                  : 'text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)] hover:bg-[var(--color-bg-2)]',
              )}
            >
              <User size={15} />
              <span>Profile</span>
            </Link>
            <Link
              to="/settings/billing"
              className={cn(
                'w-full flex items-center gap-2.5 h-8 px-2 rounded-[var(--radius-sm)] text-[13px] transition-colors',
                loc.pathname === '/settings/billing'
                  ? 'bg-[var(--color-bg-3)] text-[var(--color-fg-1)]'
                  : 'text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)] hover:bg-[var(--color-bg-2)]',
              )}
            >
              <Settings size={15} />
              <span>Billing</span>
            </Link>
          </>
        )}

        <RecentPeek />
      </nav>

      {/* User panel */}
      <div className="p-3 border-t border-[var(--color-line-2)]">
        {user ? <SignedInBlock user={user} /> : <NameEditor />}
      </div>
    </aside>
  );
}

function SearchIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function RecentPeek() {
  const history = useHistory();
  const recent = (history.data ?? []).slice(0, 3);
  if (recent.length === 0) return null;
  return (
    <>
      <div className="mt-4 mb-1 px-2 text-[10px] uppercase tracking-[0.18em] font-mono text-[var(--color-fg-4)]">
        RECENT
      </div>
      <ul className="space-y-0.5">
        {recent.map((s) => (
          <li key={s.id}>
            <Link
              to="/result/$submissionId"
              params={{ submissionId: s.id }}
              className="flex items-center gap-2 px-2 h-7 rounded-[var(--radius-sm)] text-[12px] text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)] hover:bg-[var(--color-bg-2)] group"
            >
              <span
                className={cn(
                  'font-mono numeric text-[11px] tabular w-7 shrink-0',
                  s.qualityScore >= 90
                    ? 'text-[var(--color-accent)]'
                    : s.qualityScore >= 70
                      ? 'text-[var(--color-fg-1)]'
                      : 'text-[var(--color-warn)]',
                )}
              >
                {s.qualityScore}
              </span>
              <span className="truncate">{s.problemTitle}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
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
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/u/$slug"
          params={{ slug: user.slug }}
          className="text-[13px] font-mono truncate hover:text-[var(--color-accent)] text-[var(--color-fg-1)]"
          title={user.email}
        >
          {user.displayName ?? user.slug}
        </Link>
        <span
          className={cn(
            'text-[10px] font-mono px-1.5 py-0.5 rounded-[var(--radius-xs)] border',
            user.plan === 'pro'
              ? 'border-[var(--color-accent)]/40 text-[var(--color-accent)] bg-[var(--color-accent-soft)]'
              : 'border-[var(--color-line-2)] text-[var(--color-fg-3)]',
          )}
        >
          {user.plan}
        </span>
      </div>
      <button
        onClick={() => signOut.mutate()}
        className="text-[11px] font-mono text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)] inline-flex items-center gap-1.5"
      >
        <LogOut size={11} /> sign out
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
          className="w-full bg-[var(--color-bg-1)] border border-[var(--color-line-2)] rounded-[var(--radius-sm)] px-2 py-1 font-mono text-[12px] text-[var(--color-fg-1)] focus:outline-none focus:border-[var(--color-accent)]"
        />
        <div className="flex gap-1.5">
          <button
            onClick={() => {
              if (draft.trim()) setDisplayName(draft.trim());
              setEditing(false);
            }}
            className="text-[10px] font-mono text-[var(--color-accent)] hover:underline"
          >
            save
          </button>
          <button
            onClick={() => setEditing(false)}
            className="text-[10px] font-mono text-[var(--color-fg-3)] hover:text-[var(--color-fg-1)]"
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
        <div className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-fg-3)] font-mono">
          you · anonymous
        </div>
        <div className="text-[13px] font-mono group-hover:text-[var(--color-accent)] transition-colors truncate">
          {name ?? '(no name)'}
        </div>
      </button>
      <button
        onClick={() => setSignIn(true)}
        className="text-[11px] font-mono text-[var(--color-accent)] hover:underline"
      >
        sign in →
      </button>
      {signIn && <SignInModal onClose={() => setSignIn(false)} />}
    </div>
  );
}
