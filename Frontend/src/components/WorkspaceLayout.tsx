import { useEffect, useState, type ReactNode } from 'react';
import {
  Activity,
  ExternalLink,
  FileText,
  LogOut,
  Mail,
  Menu,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchFounders,
  fetchOutreachRecords,
  fetchProfile,
  type Founder,
  type OutreachRecord,
  type UserProfile,
} from '@/lib/api';

type WorkspaceLayoutProps = {
  currentPath: string;
  children: ReactNode;
};

export default function WorkspaceLayout({ currentPath, children }: WorkspaceLayoutProps) {
  const { user, backendUser, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [founders, setFounders] = useState<Founder[]>([]);
  const [outreach, setOutreach] = useState<OutreachRecord[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (!user) {
      setFounders([]);
      setOutreach([]);
      setProfile(null);
      return;
    }

    let active = true;
    Promise.all([
      fetchFounders().catch(() => []),
      fetchOutreachRecords().catch(() => []),
      fetchProfile().catch(() => null),
    ]).then(([founderList, outreachList, userProfile]) => {
      if (!active) return;
      setFounders(founderList);
      setOutreach(outreachList);
      setProfile(userProfile);
    });

    return () => {
      active = false;
    };
  }, [user, currentPath]);

  const foundersCount = founders.length;
  const trackedCount = outreach.length;
  const sentCount = outreach.filter(
    (item) => item.status === 'Test sent' || item.status === 'Replied'
  ).length;
  const repliedCount = outreach.filter((item) => item.status === 'Replied').length;

  const firstFounderId = founders[0]?.id || 'harshil';
  const profileHref = currentPath.startsWith('/people/')
    ? currentPath
    : `/people/${encodeURIComponent(firstFounderId)}`;

  const navItems = [
    {
      label: 'Find People',
      href: '/matches',
      icon: Users,
      active: currentPath === '/matches' || currentPath === '/dashboard',
      badge: foundersCount > 0 ? String(foundersCount) : undefined,
    },
    {
      label: 'Profile & Email',
      href: profileHref,
      icon: Mail,
      active: currentPath.startsWith('/people/') || currentPath.startsWith('/draft/'),
    },
    {
      label: 'Track Outreach',
      href: '/outreach',
      icon: Activity,
      active: currentPath === '/outreach',
      badge: trackedCount > 0 ? String(trackedCount) : undefined,
    },
    {
      label: 'My Background',
      href: '/start',
      icon: Sparkles,
      active: currentPath === '/start',
    },
    {
      label: 'Resume Upload',
      href: '/resume',
      icon: FileText,
      active: currentPath === '/resume',
    },
  ];

  const displayName = backendUser?.full_name || user?.displayName || 'Founder Explorer';
  const displayEmail = backendUser?.email || user?.email || '';
  const avatarUrl = backendUser?.avatar_url || user?.photoURL || '';
  const resumeUrl = profile?.resume_url || '';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        <a href="/" className="flex items-center gap-2.5 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink">
            <span className="font-display text-lg font-bold text-lime">O</span>
          </div>
          <div>
            <p className="font-display text-base font-bold leading-tight text-ink">OutreachPilot</p>
            <p className="text-xs text-ink/50">Indian Startups</p>
          </div>
        </a>

        <p className="mt-7 px-2 font-mono-display text-[11px] font-bold uppercase tracking-wider text-ink/40">
          Workspace
        </p>

        <nav className="mt-2.5 space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-full px-3.5 py-2.5 font-inter text-sm transition-all ${
                  item.active
                    ? 'bg-ink font-semibold text-cream shadow-sm'
                    : 'font-medium text-ink/70 hover:bg-ink/5 hover:text-ink'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${item.active ? 'text-lime' : 'text-ink/55'}`} />
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono-display text-[11px] font-bold ${
                      item.active ? 'bg-cream/15 text-cream' : 'bg-ink/8 text-ink/65'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        <div className="mt-7 rounded-3xl border border-ink/10 bg-cream/70 p-4">
          <p className="font-mono-display text-[11px] font-bold uppercase tracking-wider text-ink/45">
            Overview
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white/80 p-3 text-center">
              <p className="font-display text-xl font-bold text-ink">{foundersCount}</p>
              <p className="text-[11px] text-ink/55">Founders</p>
            </div>
            <div className="rounded-2xl bg-white/80 p-3 text-center">
              <p className="font-display text-xl font-bold text-ink">{sentCount}</p>
              <p className="text-[11px] text-ink/55">Sent</p>
            </div>
            <div className="rounded-2xl bg-white/80 p-3 text-center">
              <p className="font-display text-xl font-bold text-ink">{trackedCount}</p>
              <p className="text-[11px] text-ink/55">Tracked</p>
            </div>
            <div className="rounded-2xl bg-white/80 p-3 text-center">
              <p className="font-display text-xl font-bold text-ink">{repliedCount}</p>
              <p className="text-[11px] text-ink/55">Replied</p>
            </div>
          </div>

          {resumeUrl ? (
            <a
              href={resumeUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 flex items-center justify-between rounded-2xl border border-ink/10 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink/25"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-ink/60" />
                Resume PDF
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-ink/45" />
            </a>
          ) : (
            <a
              href="/resume"
              onClick={() => setMobileOpen(false)}
              className="mt-3 flex items-center justify-between rounded-2xl border border-dashed border-ink/20 bg-white/60 px-3.5 py-2.5 text-xs font-semibold text-ink/70 transition-colors hover:border-ink/40 hover:text-ink"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5" />
                Upload Resume PDF
              </span>
            </a>
          )}
        </div>
      </div>

      <div className="mt-6 border-t border-ink/10 pt-4">
        {user ? (
          <>
            <div className="flex items-center gap-3 px-1">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-9 w-9 rounded-full border border-ink/10 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-display text-xs font-bold text-lime">
                  {displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-ink">{displayName}</p>
                {displayEmail && (
                  <p className="truncate text-xs text-ink/55">{displayEmail}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 bg-white/80 px-4 py-2 font-display text-xs font-bold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-cream"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </>
        ) : (
          <a href="/login" className="btn-primary w-full justify-center py-2.5 text-xs">
            Sign in with Google
          </a>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream text-ink antialiased lg:flex">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-ink/10 bg-cream/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <a href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink">
            <span className="font-display text-base font-bold text-lime">O</span>
          </div>
          <span className="font-display text-lg font-bold text-ink">OutreachPilot</span>
        </a>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle workspace menu"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-white/80 text-ink"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 overflow-y-auto border-r border-ink/10 bg-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-ink/10 bg-white/75 backdrop-blur-sm lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Main stage content */}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
