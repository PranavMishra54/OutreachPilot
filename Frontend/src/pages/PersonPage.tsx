import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Globe,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState, PageHeading } from '@/components/AsyncState';
import ConsentModal from '@/components/ConsentModal';
import { useAuth } from '@/hooks/useAuth';
import { trackConsentUpdated, trackEmailSendFailed, trackEmailSent } from '@/lib/analytics';
import {
  fetchFounderById,
  fetchProfile,
  getFounderDomainHref,
  getFounderInitials,
  sendFounderEmail,
  type Founder,
  type UserProfile,
} from '@/lib/api';
import { buildAutoOutreachEmail, computeFounderRelevance } from '@/lib/matching';

export default function PersonPage({ id }: { id: string }) {
  const {
    user,
    backendUser,
    gmailAccessToken,
    loading: authLoading,
    connectGmailAccess,
    updateEmailConsent,
  } = useAuth();
  const [person, setPerson] = useState<Founder | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [showConsentModal, setShowConsentModal] = useState(false);

  const loadFounder = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [founder, userProfile] = await Promise.all([
        fetchFounderById(id),
        fetchProfile().catch(() => null),
      ]);
      setPerson(founder);
      setProfile(userProfile);

      const draft = buildAutoOutreachEmail(
        founder,
        userProfile,
        backendUser?.full_name || user.displayName || ''
      );
      setSubject(draft.subject);
      setBody(draft.body);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load founder profile.');
      setPerson(null);
    } finally {
      setLoading(false);
    }
  }, [id, user, backendUser]);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadFounder();
  }, [authLoading, user, loadFounder]);

  const executeSend = async (trackConsentOverride?: boolean) => {
    if (!person) return;
    const toEmail = (backendUser?.email || user?.email || '').trim();
    if (!toEmail) {
      setSendError('No email address is available on your signed-in account.');
      return;
    }

    setSending(true);
    setSendError(null);
    setSentNotice(null);

    try {
      let token = gmailAccessToken;
      if (!token) {
        token = await connectGmailAccess();
      }
      if (!token) {
        throw new Error('Google Gmail permission is required to send email on your behalf.');
      }

      let response;
      try {
        response = await sendFounderEmail({
          founderId: person.id,
          toEmail,
          subject,
          body,
          gmailAccessToken: token,
        });
      } catch (firstErr) {
        const message = firstErr instanceof Error ? firstErr.message : '';
        if (message.toLowerCase().includes('gmail')) {
          const refreshed = await connectGmailAccess();
          if (!refreshed) throw firstErr;
          response = await sendFounderEmail({
            founderId: person.id,
            toEmail,
            subject,
            body,
            gmailAccessToken: refreshed,
          });
        } else {
          throw firstErr;
        }
      }

      const shouldTrack =
        typeof trackConsentOverride === 'boolean'
          ? trackConsentOverride
          : Boolean(backendUser?.email_track_consent || response.tracked);

      if (shouldTrack) {
        trackEmailSent({
          founderId: person.id,
          founderName: person.name,
          company: person.company,
          sector: person.sector,
          toEmail,
        });
      }

      setSentNotice(
        `Test email sent to ${toEmail}${shouldTrack ? ' and recorded in Track Outreach' : ''}.`
      );
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Failed to send email.';
      setSendError(message);
      if (backendUser?.email_track_consent) {
        trackEmailSendFailed({ founderId: person.id, reason: message });
      }
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!backendUser?.email_send_consent) {
      setShowConsentModal(true);
      return;
    }
    void executeSend();
  };

  const handleConsentConfirm = async (consent: {
    emailSendConsent: boolean;
    emailTrackConsent: boolean;
  }) => {
    await updateEmailConsent(consent.emailSendConsent, consent.emailTrackConsent);
    trackConsentUpdated(consent);
    setShowConsentModal(false);
    if (consent.emailSendConsent) {
      await executeSend(consent.emailTrackConsent);
    } else {
      setSendError('Enable "Allow sending Gmail on my behalf" to send emails automatically.');
    }
  };

  const relevance = person ? computeFounderRelevance(person, profile) : null;

  return (
    <main className="mx-auto max-w-7xl px-5 pb-20 pt-32 sm:px-8 sm:pb-28 sm:pt-40">
      <div className="mb-6">
        <a
          href="/matches"
          className="inline-flex items-center gap-2 font-display text-sm font-bold text-ink/70 hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Find People
        </a>
      </div>

      <PageHeading
        title={person?.name || 'Meet a founder.'}
        description={person ? `${person.role} · ${person.company} (${person.sector})` : 'A closer look at this match.'}
      />

      {authLoading ? (
        <LoadingState label="Checking your session…" />
      ) : !user ? (
        <EmptyState
          title="Sign in to view founder profiles."
          description="Sign in with Google to inspect founder details and send outreach emails."
          href="/login"
          action="Sign in"
        />
      ) : loading ? (
        <LoadingState label="Loading founder profile…" />
      ) : error && !person ? (
        <ErrorState message={error} onRetry={() => void loadFounder()} />
      ) : !person ? (
        <EmptyState
          title="Profile not found."
          description="This founder profile may no longer be available."
          href="/matches"
          action="Back to matches"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Founder details */}
          <article className="rounded-3xl border border-ink/10 bg-white/80 p-7 sm:p-9">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {person.photo ? (
                  <img
                    src={person.photo}
                    alt={person.name}
                    className="h-16 w-16 rounded-2xl object-cover ring-1 ring-ink/10"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-ink font-display text-lg font-bold text-lime">
                    {getFounderInitials(person.name)}
                  </div>
                )}
                <div>
                  <p className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                    {person.role}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink/70">
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                      <Building2 className="h-4 w-4 text-ink/45" />
                      {person.company}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-ink/45" />
                      {person.country}
                    </span>
                    {person.domain && (
                      <a
                        href={getFounderDomainHref(person.domain)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-ink/75 underline decoration-ink/25 underline-offset-2 hover:text-ink"
                      >
                        <Globe className="h-4 w-4 text-ink/45" />
                        {person.domain}
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {relevance && (
                  <span className="rounded-full bg-ink px-3 py-1 font-mono-display text-xs font-bold text-cream">
                    {relevance.scorePts} pts
                  </span>
                )}
                <span className="rounded-full bg-lilac/40 px-3.5 py-1 text-xs font-semibold text-ink">
                  {person.sector}
                </span>
              </div>
            </div>

            {person.description && (
              <section className="mt-8">
                <h2 className="font-display text-xl font-bold text-ink">About {person.company}</h2>
                <p className="mt-3 leading-relaxed text-ink/75">{person.description}</p>
              </section>
            )}

            {person.experience && (
              <section className="mt-6 flex items-start gap-3 rounded-2xl bg-cream/80 p-5">
                <Briefcase className="mt-0.5 h-5 w-5 shrink-0 text-ink/50" />
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Experience</h2>
                  <p className="mt-1.5 leading-relaxed text-ink/75">{person.experience}</p>
                </div>
              </section>
            )}

            {person.education && (
              <section className="mt-4 flex items-start gap-3 rounded-2xl bg-cream/80 p-5">
                <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-ink/50" />
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Education</h2>
                  <p className="mt-1.5 leading-relaxed text-ink/75">{person.education}</p>
                </div>
              </section>
            )}

            {person.skills.length > 0 && (
              <section className="mt-6">
                <h2 className="font-display text-base font-bold text-ink">Focus areas &amp; skills</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {person.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-ink/10 bg-cream px-3 py-1 text-xs font-medium text-ink/75"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-ink/8 pt-5 text-xs text-ink/55">
              {person.source && (
                <a
                  href={person.source}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-ink/75 hover:text-ink hover:underline"
                >
                  Verified source <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {person.checkedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Checked {person.checkedAt}
                </span>
              )}
            </div>
          </article>

          {/* Email Draft & Send via Gmail panel */}
          <form
            onSubmit={handleSubmit}
            className="h-fit rounded-3xl border border-ink/10 bg-white/80 p-6 sm:p-8"
          >
            <p className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
              Outreach Draft
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-ink">
              Send via Gmail
            </h2>
            <p className="mt-1 text-xs text-ink/60">
              Test mode: sends to your signed-in email ({backendUser?.email || user.email}) so you
              can verify delivery and reply tracking.
            </p>

            {sendError && (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-900"
              >
                {sendError}
              </div>
            )}

            {sentNotice && (
              <p
                role="status"
                className="mt-4 flex items-center gap-2 rounded-2xl bg-lime/50 p-3 text-xs font-medium text-ink"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{sentNotice}</span>
              </p>
            )}

            <label className="mt-5 block">
              <span className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider text-ink/60">
                Subject
              </span>
              <input
                required
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                className="w-full rounded-2xl border border-ink/15 bg-cream/70 px-4 py-2.5 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </label>

            <label className="mt-4 block">
              <span className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider text-ink/60">
                Message
              </span>
              <textarea
                required
                rows={10}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                className="w-full resize-y rounded-2xl border border-ink/15 bg-cream/70 px-4 py-3 text-sm leading-relaxed text-ink focus:border-ink focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={sending}
              className="btn-primary mt-5 w-full justify-center disabled:opacity-60"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending via Gmail...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4 text-lime" />
                  Send email via Gmail
                </>
              )}
            </button>
          </form>
        </div>
      )}

      <ConsentModal
        open={showConsentModal}
        initialSendConsent={true}
        initialTrackConsent={backendUser?.email_track_consent ?? true}
        onConfirm={handleConsentConfirm}
        onSkip={() => setShowConsentModal(false)}
      />
    </main>
  );
}
