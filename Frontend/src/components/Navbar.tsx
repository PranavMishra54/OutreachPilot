import { useEffect, useRef, useState } from 'react';
import { Menu, X, ArrowUpRight, LogOut, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const navLinks = [
  { label: 'Upload Resume', href: '/resume' },
  { label: 'Profile Setup', href: '/start' },
  { label: 'Founder Matches', href: '/matches' },
  { label: 'Outreach Tracker', href: '/outreach' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const { user, backendUser, loading, signOut } = useAuth();
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const displayName = backendUser?.full_name || user?.displayName || user?.email || 'Account';
  const firstName = displayName.split(' ')[0];
  const avatarUrl = backendUser?.avatar_url || user?.photoURL || '';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? 'bg-cream/85 backdrop-blur-xl border-b border-ink/5 py-3'
            : 'bg-transparent py-5'
        }`}
      >
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink transition-transform duration-300 group-hover:rotate-[-8deg]">
              <span className="font-display text-lg font-bold text-lime">O</span>
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-ink">
              OutreachPilot
            </span>
          </a>

          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-2 font-inter text-sm transition-all duration-300 hover:bg-ink/5 hover:text-ink ${
                  currentPath === link.href || (link.href === '/matches' && currentPath.startsWith('/people/')) || (link.href === '/outreach' && currentPath.startsWith('/draft/'))
                    ? 'bg-ink/5 font-semibold text-ink'
                    : 'font-medium text-ink/70'
                }`}
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!loading &&
              (user ? (
                <>
                  <a
                    href="/dashboard"
                    className="btn-primary px-4 py-2.5 text-sm md:px-6 md:py-3"
                  >
                    Dashboard
                  </a>
                  <div
                    ref={accountMenuRef}
                    className="relative hidden sm:block"
                    onMouseEnter={() => setAccountMenuOpen(true)}
                    onMouseLeave={() => setAccountMenuOpen(false)}
                  >
                    <button
                      type="button"
                      onClick={() => setAccountMenuOpen((open) => !open)}
                      aria-label="Account menu"
                      aria-expanded={accountMenuOpen}
                      aria-haspopup="menu"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 bg-white/80 p-0.5 transition-colors hover:border-ink/35 hover:bg-white focus:outline-none focus:ring-2 focus:ring-ink/20"
                    >
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={displayName}
                          className="h-full w-full rounded-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center rounded-full bg-ink font-display text-xs font-bold text-lime">
                          {firstName ? firstName.slice(0, 1).toUpperCase() : <User className="h-4 w-4" />}
                        </span>
                      )}
                    </button>

                    {accountMenuOpen && (
                      <div className="absolute right-0 top-full pt-2">
                        <div
                          role="menu"
                          className="w-48 rounded-2xl border border-ink/10 bg-cream p-1.5 shadow-xl shadow-ink/10"
                        >
                          <a
                            href="/profile"
                            role="menuitem"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 font-inter text-sm font-medium text-ink transition-colors hover:bg-ink/5"
                          >
                            <User className="h-4 w-4 text-ink/60" />
                            Profile
                          </a>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setAccountMenuOpen(false);
                              void signOut();
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 font-inter text-sm font-medium text-ink/80 transition-colors hover:bg-ink/5 hover:text-ink"
                          >
                            <LogOut className="h-4 w-4 text-ink/60" />
                            Logout
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <a
                  href="/signup"
                  className="btn-primary px-3 py-2.5 text-sm md:px-7 md:py-4 md:text-base"
                >
                  Get started
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              ))}

            <button
              onClick={() => setMenuOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-ink/10 bg-cream/50 md:hidden"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-menu"
            >
              {menuOpen ? (
                <X className="h-5 w-5 text-ink" />
              ) : (
                <Menu className="h-5 w-5 text-ink" />
              )}
            </button>
          </div>
        </nav>

        {menuOpen && (
          <div
            id="mobile-nav-menu"
            className="absolute right-5 top-full mt-2 w-56 rounded-2xl border border-ink/10 bg-cream p-2 shadow-xl md:hidden"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={`block rounded-full px-4 py-3 font-inter text-sm transition-colors hover:bg-ink/5 hover:text-ink ${
                  currentPath === link.href
                    ? 'font-semibold text-ink'
                    : 'font-medium text-ink/70'
                }`}
              >
                {link.label}
              </a>
            ))}
            {user && (
              <>
                <div className="my-1 border-t border-ink/10" />
                <a
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-full px-4 py-3 font-inter text-sm font-semibold text-ink hover:bg-ink/5"
                >
                  Dashboard
                </a>
                <a
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-full px-4 py-3 font-inter text-sm font-medium text-ink/80 hover:bg-ink/5"
                >
                  Profile
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void signOut();
                  }}
                  className="flex w-full items-center gap-2 rounded-full px-4 py-3 font-inter text-sm font-medium text-ink/70 hover:bg-ink/5 hover:text-ink"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            )}
          </div>
        )}
      </header>
    </>
  );
}
