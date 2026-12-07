import { useEffect, useState } from 'react';
import { ArrowUpRight, FileText, Loader2, Mail, Pencil, UserRound } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { fetchProfile, type UserProfile } from '@/lib/api';

export default function ProfilePage() {
  const { user, backendUser, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLoadingProfile(false);
      return;
    }

    let active = true;
    setLoadingProfile(true);
    setError(null);

    fetchProfile()
      .then((savedProfile) => {
        if (active) setProfile(savedProfile);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error && err.message
              ? err.message
              : 'Could not load your profile. Please try again.'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [user, retryCount]);

  const displayName =
    profile?.name || backendUser?.full_name || user?.displayName || 'Your profile';
  const displayEmail = profile?.email || backendUser?.email || user?.email || '';
  const avatarUrl = backendUser?.avatar_url || user?.photoURL || '';

  const details = [
    { label: 'Education', value: profile?.education },
    { label: 'Past companies', value: profile?.companies },
    { label: 'Skills', value: profile?.skills },
    { label: 'Interests / sectors', value: profile?.interests },
    { label: 'Looking for', value: profile?.goal },
    { label: 'Background', value: profile?.background },
  ];

  return (
    <main className="mx-auto max-w-4xl px-5 pb-20 pt-32 sm:px-8 sm:pb-28 sm:pt-40">
      <header className="mx-auto mb-10 max-w-2xl text-center">
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          Your profile
        </h1>
        <p className="mt-4 font-inter text-lg leading-relaxed text-ink/65">
          Your account and background information.
        </p>
      </header>

      {authLoading || loadingProfile ? (
        <div className="flex items-center justify-center gap-3 rounded-3xl border border-ink/10 bg-white/75 p-10 text-sm text-ink/65">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading your profile...
        </div>
      ) : !user ? (
        <section className="rounded-3xl border border-ink/10 bg-white/75 p-8 text-center shadow-sm">
          <UserRound className="mx-auto h-8 w-8 text-ink/50" />
          <h2 className="mt-4 font-display text-xl font-bold text-ink">Sign in to view your profile</h2>
          <p className="mt-2 font-inter text-sm text-ink/65">
            Your account and saved background details will appear here.
          </p>
          <a href="/login?redirect=%2Fprofile" className="btn-primary mt-6 inline-flex px-6 py-3">
            Sign in with Google
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </section>
      ) : (
        <div className="space-y-6">
          <section className="flex flex-col gap-5 rounded-3xl border border-ink/10 bg-white/75 p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex min-w-0 items-center gap-4">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-16 w-16 shrink-0 rounded-full border border-ink/10 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink font-display text-2xl font-bold text-lime">
                  {displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="truncate font-display text-2xl font-bold text-ink">{displayName}</h2>
                {displayEmail && (
                  <p className="mt-1 flex items-center gap-2 truncate font-inter text-sm text-ink/60">
                    <Mail className="h-4 w-4 shrink-0" />
                    {displayEmail}
                  </p>
                )}
              </div>
            </div>
            <a href="/start" className="btn-outline shrink-0 px-5 py-3">
              <Pencil className="h-4 w-4" />
              {profile ? 'Edit profile' : 'Complete profile'}
            </a>
          </section>

          {error && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          )}

          <section className="rounded-3xl border border-ink/10 bg-white/75 p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-ink">Your background</h2>
              {profile?.resume_url && (
                <a
                  href={profile.resume_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2 font-inter text-xs font-semibold text-ink transition-colors hover:border-ink/35"
                >
                  <FileText className="h-4 w-4" />
                  View resume
                </a>
              )}
            </div>

            {profile ? (
              <dl className="mt-6 grid gap-5 sm:grid-cols-2">
                {details.map(({ label, value }) => (
                  <div key={label} className="min-w-0 rounded-2xl bg-cream/70 p-4">
                    <dt className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                      {label}
                    </dt>
                    <dd className="mt-2 whitespace-pre-wrap break-words font-inter text-sm leading-relaxed text-ink/80">
                      {value?.trim() || 'Not provided'}
                    </dd>
                  </div>
                ))}
                <div className="min-w-0 rounded-2xl bg-cream/70 p-4">
                  <dt className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                    Resume
                  </dt>
                  <dd className="mt-2 break-words font-inter text-sm leading-relaxed text-ink/80">
                    {profile.resume_file_name || (profile.resume_url ? 'Resume on file' : 'Not uploaded')}
                  </dd>
                </div>
              </dl>
            ) : error ? (
              <p className="mt-5 font-inter text-sm text-ink/60">
                Profile details could not be loaded.
              </p>
            ) : (
              <div className="mt-5 rounded-2xl bg-cream/70 p-5">
                <p className="font-inter text-sm leading-relaxed text-ink/65">
                  You haven’t added your background details yet.
                </p>
                <a href="/start" className="mt-4 inline-flex items-center gap-2 font-display text-sm font-bold text-ink hover:underline">
                  Complete your profile
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
