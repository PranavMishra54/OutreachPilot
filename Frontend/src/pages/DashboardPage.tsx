import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MessageSquareReply,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState, PageHeading } from '@/components/AsyncState';
import ConsentModal from '@/components/ConsentModal';
import { useAuth } from '@/hooks/useAuth';
import { trackConsentUpdated, trackEmailReplyReceived } from '@/lib/analytics';
import {
  checkGmailReplies,
  fetchFounders,
  fetchOutreachRecords,
  fetchProfile,
  type Founder,
  type OutreachRecord,
  type UserProfile,
} from '@/lib/api';
import { computeFounderRelevance } from '@/lib/matching';

export default function DashboardPage() {
  const {
    user,
    backendUser,
    gmailAccessToken,
    loading: authLoading,
    connectGmailAccess,
    updateEmailConsent,
  } = useAuth();

  const [founders, setFounders] = useState<Founder[]>([]);
  const [outreach, setOutreach] = useState<OutreachRecord[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncingReplies, setSyncingReplies] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [showConsentModal, setShowConsentModal] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [founderList, outreachList, userProfile] = await Promise.all([
        fetchFounders(),
        fetchOutreachRecords().catch(() => []),
        fetchProfile().catch(() => null),
      ]);
      setFounders(founderList);
      setOutreach(outreachList);
      setProfile(userProfile);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadDashboard();
  }, [authLoading, user, loadDashboard]);

  const handleCheckReplies = async () => {
    setSyncingReplies(true);
    setError(null);
    setSyncNotice(null);

    try {
      let token = gmailAccessToken;
      if (!token) {
        token = await connectGmailAccess();
      }
      if (!token) {
        throw new Error('Connect your Google account with Gmail access to check replies.');
      }

      let result;
      try {
        result = await checkGmailReplies(token);
      } catch (firstErr) {
        const message = firstErr instanceof Error ? firstErr.message : '';
        if (message.toLowerCase().includes('gmail')) {
          const refreshed = await connectGmailAccess();
          if (!refreshed) throw firstErr;
          result = await checkGmailReplies(refreshed);
        } else {
          throw firstErr;
        }
      }

      if (result.newRepliesCount > 0 && backendUser?.email_track_consent) {
        trackEmailReplyReceived({ newRepliesCount: result.newRepliesCount });
      }

      setSyncNotice(
        result.checkedCount === 0
          ? 'No Gmail threads to check yet. Send an email from Matches first.'
          : result.newRepliesCount > 0
            ? `Found ${result.newRepliesCount} new ${result.newRepliesCount === 1 ? 'reply' : 'replies'} across ${result.checkedCount} tracked ${result.checkedCount === 1 ? 'thread' : 'threads'}.`
            : `Checked ${result.checkedCount} tracked ${result.checkedCount === 1 ? 'thread' : 'threads'} — no new replies yet.`
      );

      await loadDashboard();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Failed to check Gmail replies.');
    } finally {
      setSyncingReplies(false);
    }
  };

  const handleConsentSave = async (consent: {
    emailSendConsent: boolean;
    emailTrackConsent: boolean;
  }) => {
    await updateEmailConsent(consent.emailSendConsent, consent.emailTrackConsent);
    trackConsentUpdated(consent);
    setShowConsentModal(false);
  };

  const sentCount = outreach.filter(
    (item) => item.status === 'Test sent' || item.status === 'Replied'
  ).length;
  const repliedCount = outreach.filter((item) => item.status === 'Replied').length;
  const replyRate = sentCount > 0 ? Math.round((repliedCount / sentCount) * 100) : 0;

  const topMatches = useMemo(() => {
    return founders
      .map((founder) => ({
        founder,
        relevance: computeFounderRelevance(founder, profile),
      }))
      .sort((a, b) => b.relevance.scorePts - a.relevance.scorePts)
      .slice(0, 4);
  }, [founders, profile]);

  const profileCompleted = Boolean(profile?.skills?.trim() && profile?.goal?.trim());
  const resumeUploaded = Boolean(profile?.resume_url);

  return (
    <main className="relative overflow-hidden bg-cream pb-16 pt-28 sm:pb-20 sm:pt-32 grain">
      {/* Hero-style background accents */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-10 -right-20 h-72 w-72 rounded-full bg-lime/20 blur-3xl" />
        <div className="absolute top-40 -left-20 h-80 w-80 rounded-full bg-lilac/20 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <PageHeading
            title="Everything in one place."
            description="A clear view of your profile setup, founder matches, and outreach."
          />

          {user && (
            <div className="mb-0 flex flex-wrap gap-3 sm:mb-10">
              <button
                type="button"
                onClick={() => void handleCheckReplies()}
                disabled={syncingReplies}
                className="btn-primary justify-center disabled:opacity-60"
              >
                {syncingReplies ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking Gmail...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 text-lime" />
                    Check Gmail replies
                  </>
                )}
              </button>
              <a href="/matches" className="btn-outline justify-center">
                Explore matches
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          )}
        </div>

        {syncNotice && (
          <p
            role="status"
            className="mb-6 flex items-center gap-2 rounded-2xl bg-lime/45 px-4 py-3 text-sm font-medium text-ink"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {syncNotice}
          </p>
        )}

        {authLoading ? (
          <LoadingState label="Checking your session…" />
        ) : !user ? (
          <EmptyState
            title="Sign in to open your dashboard."
            description="Sign in with Google to track your founder matches, sent Gmail messages, and replies."
            href="/login"
            action="Sign in with Google"
          />
        ) : loading ? (
          <LoadingState label="Loading your dashboard…" />
        ) : error && founders.length === 0 ? (
          <ErrorState message={error} onRetry={() => void loadDashboard()} />
        ) : (
          <div className="space-y-7">
            {error && <ErrorState message={error} />}

            {/* Setup & Permissions Checklist */}
            <section aria-labelledby="setup-heading">
              <div className="mb-4">
                <h2 id="setup-heading" className="font-display text-xl font-bold text-ink">
                  Your setup
                </h2>
                <p className="mt-1 text-sm text-ink/60">
                  Keep your profile, resume, and email permissions ready.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <a
                  href="/start"
                  className="flex flex-col justify-between rounded-3xl border border-ink/8 bg-white/70 p-5 shadow-sm transition-all hover:border-ink/20 hover:shadow-lg hover:shadow-ink/5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <UserCheck className="h-5 w-5 text-ink/70" />
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          profileCompleted ? 'bg-lime/70 text-ink' : 'bg-sunny/60 text-ink'
                        }`}
                      >
                        {profileCompleted ? 'Complete' : 'Needs info'}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-ink">Profile</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink/65">
                      {profileCompleted
                        ? 'Your background is ready to personalize founder matches.'
                        : 'Add your skills and career goal to improve your matches.'}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 font-display text-xs font-bold text-ink">
                    {profileCompleted ? 'Review profile' : 'Complete profile'}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </a>

                <div className="flex flex-col justify-between rounded-3xl border border-ink/8 bg-white/70 p-5 shadow-sm">
                  <div>
                    <div className="flex items-center justify-between">
                      <FileText className="h-5 w-5 text-ink/70" />
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          resumeUploaded ? 'bg-lime/70 text-ink' : 'bg-ink/8 text-ink/70'
                        }`}
                      >
                        {resumeUploaded ? 'Uploaded' : 'Not uploaded'}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-ink">Resume</h3>
                    <p
                      className="mt-1 truncate text-sm text-ink/65"
                      title={profile?.resume_file_name || undefined}
                    >
                      {resumeUploaded
                        ? profile?.resume_file_name || 'Resume attached to your profile'
                        : 'Upload a resume to keep your profile complete.'}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <a
                      href="/resume"
                      className="inline-flex items-center gap-1 font-display text-xs font-bold text-ink hover:underline"
                    >
                      {resumeUploaded ? 'Update resume' : 'Upload resume'}{' '}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    {profile?.resume_url && (
                      <a
                        href={profile.resume_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-display text-xs font-bold text-ink/70 hover:text-ink hover:underline"
                      >
                        View PDF <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-3xl border border-ink/8 bg-white/70 p-5 shadow-sm">
                  <div>
                    <div className="flex items-center justify-between">
                      <ShieldCheck className="h-5 w-5 text-ink/70" />
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          backendUser?.email_send_consent
                            ? 'bg-lime/70 text-ink'
                            : 'bg-sunny/60 text-ink'
                        }`}
                      >
                        {backendUser?.email_send_consent ? 'Ready' : 'Action needed'}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-ink">
                      Email permissions
                    </h3>
                    <div className="mt-3 space-y-2 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-ink/65">Gmail sending</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            backendUser?.email_send_consent
                              ? 'bg-lime/70 text-ink'
                              : 'bg-sunny/60 text-ink'
                          }`}
                        >
                          {backendUser?.email_send_consent ? 'Allowed' : 'Off'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-ink/65">Activity tracking</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            backendUser?.email_track_consent
                              ? 'bg-lime/70 text-ink'
                              : 'bg-ink/8 text-ink/70'
                          }`}
                        >
                          {backendUser?.email_track_consent ? 'Allowed' : 'Off'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowConsentModal(true)}
                    className="mt-4 inline-flex w-fit items-center gap-1 font-display text-xs font-bold text-ink hover:underline"
                  >
                    Manage consent <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>

            <section aria-labelledby="pipeline-heading">
              <div className="mb-4">
                <h2 id="pipeline-heading" className="font-display text-xl font-bold text-ink">
                  Pipeline overview
                </h2>
                <p className="mt-1 text-sm text-ink/60">
                  Your founder pool and outreach results at a glance.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-3xl border border-ink/8 bg-white/70 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                      Founders
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-lime">
                      <Users className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-ink">{founders.length}</p>
                  <p className="mt-1 text-xs text-ink/60">Available to explore</p>
                </div>

                <div className="rounded-3xl border border-ink/8 bg-white/70 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                      Emails sent
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lilac/50 text-ink">
                      <Mail className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-ink">{sentCount}</p>
                  <p className="mt-1 text-xs text-ink/60">{outreach.length} tracked records</p>
                </div>

                <div className="rounded-3xl border border-ink/8 bg-white/70 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                      Replies
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime/70 text-ink">
                      <MessageSquareReply className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-ink">{repliedCount}</p>
                  <p className="mt-1 text-xs text-ink/60">Synced from Gmail</p>
                </div>

                <div className="rounded-3xl border border-ink/8 bg-white/70 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                      Reply rate
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sunny/60 text-ink">
                      <BarChart3 className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-ink">{replyRate}%</p>
                  <p className="mt-1 text-xs text-ink/60">Replies per sent email</p>
                </div>
              </div>
            </section>

            {/* Outreach Activity + Top Matches */}
            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-ink/8 bg-white/70 p-6 shadow-sm sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                      Outreach Activity
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-ink">
                      Recent tracked emails
                    </h2>
                  </div>
                  <a
                    href="/outreach"
                    className="inline-flex items-center gap-1 font-display text-xs font-bold text-ink hover:underline"
                  >
                    View all <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                {outreach.length === 0 ? (
                  <p className="mt-6 rounded-2xl bg-cream/70 p-5 text-sm text-ink/65">
                    No outreach yet.{' '}
                    <a href="/matches" className="font-semibold text-ink underline underline-offset-2">
                      Explore matches
                    </a>
                    , open a founder profile, and send your first email.
                  </p>
                ) : (
                  <div className="mt-5 space-y-3">
                    {outreach.slice(0, 5).map((item) => (
                      <div
                        key={item.founderId}
                        className="rounded-2xl border border-ink/8 bg-cream/65 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-display text-base font-bold text-ink">
                            {item.founderName}{' '}
                            {item.company && (
                              <span className="font-inter text-xs font-normal text-ink/60">
                                · {item.company}
                              </span>
                            )}
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              item.status === 'Replied'
                                ? 'bg-lime/70 text-ink'
                                : 'bg-ink text-cream'
                            }`}
                          >
                            {item.status === 'Test sent' ? 'Sent via Gmail' : item.status}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs text-ink/70">{item.subject}</p>
                        {item.replySnippet && (
                          <p className="mt-2 rounded-xl bg-lime/35 px-3 py-1.5 text-xs text-ink">
                            <strong>Reply:</strong> {item.replySnippet}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-ink/8 bg-white/70 p-6 shadow-sm sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                      Top Matches
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-ink">
                      Best-fit founders
                    </h2>
                  </div>
                  <a
                    href="/matches"
                    className="inline-flex items-center gap-1 font-display text-xs font-bold text-ink hover:underline"
                  >
                    See all {founders.length} <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                {topMatches.length > 0 ? (
                  <div className="mt-5 space-y-3">
                    {topMatches.map(({ founder, relevance }) => (
                      <a
                        key={founder.id}
                        href={`/people/${encodeURIComponent(founder.id)}`}
                        className="flex items-center justify-between gap-4 rounded-2xl border border-ink/8 bg-cream/65 p-4 transition-colors hover:border-ink/25 hover:bg-white"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-display text-base font-bold text-ink">
                            {founder.name}
                          </p>
                          <p className="truncate text-xs text-ink/60">
                            {founder.role} · {founder.company} ({founder.sector})
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 font-mono-display text-xs font-bold text-lime">
                          {relevance.scorePts} pts
                        </span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="mt-6 rounded-2xl bg-cream/70 p-5 text-sm text-ink/65">
                    No founder matches yet. Complete your profile and explore the founder list.
                  </p>
                )}
              </div>
            </section>
          </div>
        )}
      </div>

      <ConsentModal
        open={showConsentModal}
        initialSendConsent={backendUser?.email_send_consent ?? true}
        initialTrackConsent={backendUser?.email_track_consent ?? true}
        onConfirm={handleConsentSave}
        onSkip={() => setShowConsentModal(false)}
      />
    </main>
  );
}
