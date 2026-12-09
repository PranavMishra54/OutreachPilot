import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  ExternalLink,
  FileText,
  LayoutDashboard,
  Mail,
  MessageSquareReply,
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

type DashboardTab = 'overview' | 'matches' | 'outreach' | 'setup';

export default function DashboardPage() {
  const {
    user,
    backendUser,
    gmailAccessToken,
    loading: authLoading,
    updateEmailConsent,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [founders, setFounders] = useState<Founder[]>([]);
  const [outreach, setOutreach] = useState<OutreachRecord[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConsentModal, setShowConsentModal] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      if (gmailAccessToken) {
        try {
          const result = await checkGmailReplies(gmailAccessToken);
          if (result.newRepliesCount > 0 && backendUser?.email_track_consent) {
            trackEmailReplyReceived({ newRepliesCount: result.newRepliesCount });
          }
        } catch {
          // Silently fall back to stored Supabase records if Gmail token is unavailable/expired
        }
      }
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
  }, [user, gmailAccessToken, backendUser]);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadDashboard();
  }, [authLoading, user, loadDashboard]);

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

  const rankedFounders = useMemo(() => {
    return founders
      .map((founder) => ({
        founder,
        relevance: computeFounderRelevance(founder, profile),
      }))
      .sort((a, b) => b.relevance.scorePts - a.relevance.scorePts);
  }, [founders, profile]);

  const profileCompleted = Boolean(profile?.skills?.trim() && profile?.goal?.trim());
  const resumeUploaded = Boolean(profile?.resume_url);

  const sidebarTabs: Array<{
    id: DashboardTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'matches',
      label: 'Founder Matches',
      icon: Users,
      badge: founders.length > 0 ? String(founders.length) : undefined,
    },
    {
      id: 'outreach',
      label: 'Outreach & Replies',
      icon: Mail,
      badge: outreach.length > 0 ? String(outreach.length) : undefined,
    },
    { id: 'setup', label: 'Setup & Resume', icon: ShieldCheck },
  ];

  return (
    <main className="relative overflow-x-clip bg-cream pb-16 pt-28 sm:pb-20 sm:pt-32 grain">
      {/* Hero-style background accents */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-10 -right-20 h-72 w-72 rounded-full bg-lime/20 blur-3xl" />
        <div className="absolute top-40 -left-20 h-80 w-80 rounded-full bg-lilac/20 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <PageHeading
          title="Everything in one place."
          description="A clear view of your profile setup, founder matches, and outreach."
        />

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
          <div
            className={`grid gap-6 lg:grid-cols-[270px_1fr] ${
              activeTab === 'overview' ? 'lg:items-stretch' : 'lg:items-start'
            }`}
          >
            {/* Dashboard Sidebar */}
            <aside
              aria-label="Dashboard sections"
              className="rounded-3xl border border-ink/10 bg-white/75 p-5 shadow-sm sm:p-6 lg:sticky lg:top-28 lg:flex lg:flex-col lg:justify-between"
            >
              <div>
                <p className="px-3 font-display text-lg font-bold tracking-tight text-ink">
                  Dashboard
                </p>
                <nav className="mt-3.5 flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:space-y-1.5 lg:overflow-visible lg:pb-0">
                {sidebarTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex shrink-0 items-center justify-between gap-3 rounded-full px-3.5 py-2.5 font-inter text-sm transition-all ${
                        isActive
                          ? 'bg-ink font-semibold text-cream shadow-sm'
                          : 'font-medium text-ink/70 hover:bg-ink/5 hover:text-ink'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className={`h-4 w-4 ${isActive ? 'text-lime' : 'text-ink/55'}`} />
                        {tab.label}
                      </span>
                      {tab.badge && (
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono-display text-[11px] font-bold ${
                            isActive ? 'bg-cream/15 text-cream' : 'bg-ink/8 text-ink/65'
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
              </div>

              <div className="mt-5 hidden border-t border-ink/10 pt-4 lg:block">
                <p className="px-3 font-mono-display text-[11px] font-bold uppercase tracking-wider text-ink/45">
                  Quick Stats
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 px-1">
                  <div className="rounded-2xl bg-cream/80 p-2.5 text-center">
                    <p className="font-display text-lg font-bold text-ink">{sentCount}</p>
                    <p className="text-[11px] text-ink/55">Sent</p>
                  </div>
                  <div className="rounded-2xl bg-cream/80 p-2.5 text-center">
                    <p className="font-display text-lg font-bold text-ink">{repliedCount}</p>
                    <p className="text-[11px] text-ink/55">Replied</p>
                  </div>
                </div>
              </div>
            </aside>

            {/* Main Dashboard Detail Panel */}
            <div className="min-w-0 space-y-7">
              {error && <ErrorState message={error} />}

              {activeTab === 'overview' && (
                <section
                  aria-labelledby="pipeline-heading"
                  className="flex h-full flex-col justify-between rounded-3xl border border-ink/8 bg-white/70 p-6 shadow-sm sm:p-8"
                >
                  <div className="mb-5">
                    <h2 id="pipeline-heading" className="font-display text-2xl font-bold text-ink">
                      Pipeline overview
                    </h2>
                    <p className="mt-1 text-sm text-ink/60">
                      Your founder pool and outreach results at a glance.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col justify-between rounded-2xl border border-ink/8 bg-cream/65 p-5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                          Founders
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-lime">
                          <Users className="h-4 w-4" />
                        </span>
                      </div>
                      <div className="mt-4">
                        <p className="font-display text-3xl font-bold text-ink">{founders.length}</p>
                        <p className="mt-1 text-xs text-ink/60">Available to explore</p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-ink/8 bg-cream/65 p-5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                          Emails sent
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lilac/50 text-ink">
                          <Mail className="h-4 w-4" />
                        </span>
                      </div>
                      <div className="mt-4">
                        <p className="font-display text-3xl font-bold text-ink">{sentCount}</p>
                        <p className="mt-1 text-xs text-ink/60">{outreach.length} tracked records</p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-ink/8 bg-cream/65 p-5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                          Replies
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime/70 text-ink">
                          <MessageSquareReply className="h-4 w-4" />
                        </span>
                      </div>
                      <div className="mt-4">
                        <p className="font-display text-3xl font-bold text-ink">{repliedCount}</p>
                        <p className="mt-1 text-xs text-ink/60">Synced from Gmail</p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-ink/8 bg-cream/65 p-5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                          Reply rate
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sunny/60 text-ink">
                          <BarChart3 className="h-4 w-4" />
                        </span>
                      </div>
                      <div className="mt-4">
                        <p className="font-display text-3xl font-bold text-ink">{replyRate}%</p>
                        <p className="mt-1 text-xs text-ink/60">Replies per sent email</p>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {activeTab === 'matches' && (
                <section className="rounded-3xl border border-ink/8 bg-white/70 p-6 shadow-sm sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-ink">Founder Matches</h2>
                      <p className="mt-1 text-sm text-ink/60">
                        All {rankedFounders.length} founders ranked by skill, sector, and institution overlap.
                      </p>
                    </div>
                    <a href="/matches" className="btn-outline px-4 py-2 text-xs">
                      Open full matches <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    {rankedFounders.map(({ founder, relevance }) => (
                      <a
                        key={founder.id}
                        href={`/people/${encodeURIComponent(founder.id)}`}
                        className="group flex flex-col justify-between rounded-2xl border border-ink/10 bg-cream/65 p-5 transition-all hover:border-ink/25 hover:bg-white hover:shadow-md"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-mono-display text-[11px] font-bold uppercase tracking-wider text-ink/45">
                                {founder.role}
                              </p>
                              <h3 className="mt-0.5 truncate font-display text-lg font-bold text-ink">
                                {founder.name}
                              </h3>
                              <p className="truncate text-xs text-ink/65">
                                {founder.company} · {founder.sector}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 font-mono-display text-xs font-bold text-lime">
                              {relevance.scorePts} pts
                            </span>
                          </div>
                          {founder.description && (
                            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink/70">
                              {founder.description}
                            </p>
                          )}
                        </div>
                        {relevance.reasons.length > 0 && (
                          <p className="mt-3 truncate text-xs font-medium text-ink/75">
                            {relevance.reasons[0]}
                          </p>
                        )}
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {activeTab === 'outreach' && (
                <section className="rounded-3xl border border-ink/8 bg-white/70 p-6 shadow-sm sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-ink">
                        Outreach &amp; Replies
                      </h2>
                      <p className="mt-1 text-sm text-ink/60">
                        {sentCount} sent · {repliedCount} replied · {replyRate}% response rate
                      </p>
                    </div>
                    <a href="/outreach" className="btn-outline px-4 py-2 text-xs">
                      Open outreach tracker <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  {outreach.length === 0 ? (
                    <p className="mt-6 rounded-2xl bg-cream/70 p-5 text-sm text-ink/65">
                      No outreach tracked yet. Open a founder profile to send your first email.
                    </p>
                  ) : (
                    <div className="mt-6 space-y-3">
                      {outreach.map((item) => (
                        <div
                          key={item.founderId}
                          className="rounded-2xl border border-ink/10 bg-cream/65 p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="font-display text-lg font-bold text-ink">
                                {item.founderName}
                                {item.company && (
                                  <span className="font-inter text-sm font-normal text-ink/60">
                                    {' '}
                                    · {item.company}
                                  </span>
                                )}
                              </h3>
                              <p className="mt-0.5 text-xs text-ink/65">Subject: {item.subject}</p>
                            </div>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                item.status === 'Replied'
                                  ? 'bg-lime/70 text-ink'
                                  : 'bg-ink text-cream'
                              }`}
                            >
                              {item.status === 'Test sent' ? 'Sent via Gmail' : item.status}
                            </span>
                          </div>
                          {item.replySnippet && (
                            <p className="mt-3 rounded-xl bg-lime/35 px-3.5 py-2 text-xs leading-relaxed text-ink">
                              <strong>Latest reply:</strong> {item.replySnippet}
                            </p>
                          )}
                          <div className="mt-3 flex items-center justify-between text-xs text-ink/50">
                            <span>
                              {item.updatedAt ? `Updated ${new Date(item.updatedAt).toLocaleString()}` : ''}
                            </span>
                            <a
                              href={`/people/${encodeURIComponent(item.founderId)}`}
                              className="font-display font-bold text-ink hover:underline"
                            >
                              View founder <ArrowUpRight className="inline h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {activeTab === 'setup' && (
                <section aria-labelledby="setup-heading">
                  <div className="mb-4">
                    <h2 id="setup-heading" className="font-display text-xl font-bold text-ink">
                      Your setup &amp; permissions
                    </h2>
                    <p className="mt-1 text-sm text-ink/60">
                      Keep your profile, resume, and email permissions ready.
                    </p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    <a
                      href="/profile"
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
                        {profileCompleted ? 'Edit profile' : 'Complete profile'}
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
              )}
            </div>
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
