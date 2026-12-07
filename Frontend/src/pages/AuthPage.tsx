import { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import ConsentModal from '@/components/ConsentModal';
import { useAuth } from '@/hooks/useAuth';
import { trackConsentUpdated } from '@/lib/analytics';
import { navigate } from '@/lib/navigation';

type AuthMode = 'signin' | 'signup';

function GoogleLogo() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function getSafeRedirectTarget(): string {
  const params = new URLSearchParams(window.location.search);
  const redirect = params.get('redirect');
  if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return redirect;
  }
  return '/start';
}

export default function AuthPage({ initialMode = 'signin' }: { initialMode?: AuthMode }) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const {
    user,
    backendUser,
    loading,
    signingIn,
    isNewUser,
    error,
    isConfigured,
    signInWithGoogle,
    updateEmailConsent,
    signOut,
    clearError,
    clearNewUserFlag,
  } = useAuth();

  useEffect(() => {
    if (user && isNewUser) {
      setShowConsentModal(true);
    }
  }, [user, isNewUser]);

  const handleModeChange = (nextMode: AuthMode) => {
    clearError();
    setMode(nextMode);
  };

  const handleGoogleAuth = async () => {
    const result = await signInWithGoogle();
    if (result.ok) {
      if (result.isNewUser) {
        setShowConsentModal(true);
      } else {
        navigate(getSafeRedirectTarget());
      }
    }
  };

  const handleSaveConsent = async (consent: {
    emailSendConsent: boolean;
    emailTrackConsent: boolean;
  }) => {
    await updateEmailConsent(consent.emailSendConsent, consent.emailTrackConsent);
    trackConsentUpdated(consent);
    setShowConsentModal(false);
    clearNewUserFlag();
    navigate('/resume');
  };

  const handleSkipConsent = () => {
    setShowConsentModal(false);
    clearNewUserFlag();
    navigate('/resume');
  };

  const isSignUp = mode === 'signup';
  const displayName = backendUser?.full_name || user?.displayName || 'Founder Explorer';
  const displayEmail = backendUser?.email || user?.email || '';
  const avatarUrl = backendUser?.avatar_url || user?.photoURL || '';

  return (
    <main className="relative overflow-hidden bg-cream px-5 pb-24 pt-32 sm:px-8 sm:pb-32 sm:pt-40 grain">
      {/* Background accents matching landing */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-12 -right-24 h-72 w-72 rounded-full bg-lime/25 blur-3xl" />
        <div className="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-lilac/25 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Left editorial column */}
        <div>
          <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-ink sm:text-5xl">
            {isSignUp ? 'Create your account with Google.' : 'Sign in to OutreachPilot.'}
          </h1>
          <p className="mt-5 max-w-md font-inter text-base leading-relaxed text-ink/70 sm:text-lg">
            {isSignUp
              ? 'Get matched with Indian startup founders, save your background, and manage every outreach draft in one place.'
              : 'Pick up where you left off with your founder matches, background profile, and outreach drafts.'}
          </p>

          <ul className="mt-8 space-y-3 text-sm text-ink/75">
            <li className="flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime text-ink">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <span>One-click Google sign-in &amp; sign-up — no passwords to manage</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime text-ink">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <span>Secured by Firebase Auth and synced with your OutreachPilot profile</span>
            </li>
          </ul>
        </div>

        {/* Right auth card */}
        <section
          aria-label="Google authentication"
          className="rounded-3xl border border-ink/10 bg-white/80 p-6 shadow-xl shadow-ink/5 backdrop-blur-sm sm:p-9"
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-ink" />
              <p className="mt-4 font-inter text-sm text-ink/60">Checking your session...</p>
            </div>
          ) : user ? (
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-lime/60 px-3 py-1 font-mono-display text-xs font-bold uppercase tracking-wider text-ink">
                <ShieldCheck className="h-3.5 w-3.5" />
                Signed in with Google
              </div>

              <div className="mt-6 flex items-center gap-4 rounded-2xl border border-ink/10 bg-cream/70 p-4">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-12 w-12 rounded-full border border-ink/10 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-lime">
                    {displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold text-ink">{displayName}</p>
                  {displayEmail && (
                    <p className="truncate font-inter text-sm text-ink/60">{displayEmail}</p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <a href="/profile" className="btn-primary w-full justify-center py-3.5">
                  Continue to profile
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a href="/matches" className="btn-outline w-full justify-center py-3.5">
                  Explore founder matches
                </a>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 font-inter text-sm font-medium text-ink/60 transition-colors hover:bg-ink/5 hover:text-ink"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div>
              {/* Sign in / Sign up mode tabs */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 rounded-full border border-ink/10 bg-cream p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => handleModeChange('signin')}
                  className={`rounded-full px-4 py-2 font-display text-sm font-bold transition-all ${
                    mode === 'signin'
                      ? 'bg-ink text-cream shadow-sm'
                      : 'text-ink/60 hover:text-ink'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => handleModeChange('signup')}
                  className={`rounded-full px-4 py-2 font-display text-sm font-bold transition-all ${
                    mode === 'signup'
                      ? 'bg-ink text-cream shadow-sm'
                      : 'text-ink/60 hover:text-ink'
                  }`}
                >
                  Sign up
                </button>
              </div>

              <div className="mt-7">
                <h2 className="font-display text-2xl font-bold text-ink">
                  {isSignUp ? 'Get started' : 'Welcome back'}
                </h2>
                <p className="mt-2 font-inter text-sm leading-relaxed text-ink/65">
                  {isSignUp
                    ? 'Use your Google account to create your OutreachPilot profile.'
                    : 'Continue with the Google account linked to your OutreachPilot profile.'}
                </p>
              </div>

              {!isConfigured && (
                <div
                  role="status"
                  className="mt-5 rounded-2xl border border-amber-300 bg-sunny/30 p-4 text-xs leading-relaxed text-ink"
                >
                  <p className="font-display font-bold">Firebase web config required</p>
                  <p className="mt-1 text-ink/80">
                    Copy <code className="font-mono-display">Frontend/.env.example</code> to{' '}
                    <code className="font-mono-display">Frontend/.env</code> and add your Firebase
                    web app keys for project{' '}
                    <code className="font-mono-display">outreachpilot-99a19</code>.
                  </p>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={() => void handleGoogleAuth()}
                disabled={signingIn || !isConfigured}
                className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border-2 border-ink bg-white px-6 py-4 font-display text-base font-bold text-ink shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-cream hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleLogo />
                    <span>{isSignUp ? 'Sign up with Google' : 'Sign in with Google'}</span>
                  </>
                )}
              </button>

              <div className="mt-6 rounded-2xl border border-ink/8 bg-cream/60 px-4 py-3 text-center">
                <p className="font-mono-display text-[11px] font-bold uppercase tracking-wider text-ink/50">
                  Google Sign-In Only
                </p>
                <p className="mt-1 font-inter text-xs text-ink/60">
                  Only Google authentication is supported for sign in and sign up.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
      <ConsentModal
        open={showConsentModal}
        onConfirm={handleSaveConsent}
        onSkip={handleSkipConsent}
      />
    </main>
  );
}
