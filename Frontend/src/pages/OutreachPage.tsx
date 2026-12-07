import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  MailCheck,
  MessageSquareReply,
  RefreshCw,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState, PageHeading } from '@/components/AsyncState';
import { useAuth } from '@/hooks/useAuth';
import { trackEmailReplyReceived } from '@/lib/analytics';
import { checkGmailReplies, fetchOutreachRecords, type OutreachRecord } from '@/lib/api';

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'Replied':
      return 'bg-lime/70 text-ink';
    case 'Test sent':
      return 'bg-ink text-cream';
    default:
      return 'border border-ink/15 bg-cream text-ink/75';
  }
}

function formatStatusLabel(status: string): string {
  if (status === 'Test sent') return 'Sent via Gmail';
  return status;
}

export default function OutreachPage() {
  const { user, backendUser, gmailAccessToken, loading: authLoading, connectGmailAccess } = useAuth();
  const [records, setRecords] = useState<OutreachRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncingReplies, setSyncingReplies] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchOutreachRecords();
      setRecords(list);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load outreach records.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadRecords();
  }, [authLoading, user, loadRecords]);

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
        throw new Error('Connect your Google account with Gmail read access to check replies.');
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

      await loadRecords();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Failed to check Gmail replies.');
    } finally {
      setSyncingReplies(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-5 pb-20 pt-32 sm:px-8 sm:pb-28 sm:pt-40">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeading
          title="Keep every conversation in view."
          description="Track emails sent via Gmail from OutreachPilot and sync replies directly from your inbox."
        />

        {user && (
          <div className="mb-10 shrink-0">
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
                  <RefreshCw className="h-4 w-4" />
                  Check Gmail replies
                </>
              )}
            </button>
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
          title="Sign in to view your outreach tracker."
          description="Sign in with Google to track sent Gmail messages and check founder replies."
          href="/login"
          action="Sign in"
        />
      ) : loading ? (
        <LoadingState label="Loading your tracked outreach…" />
      ) : error && records.length === 0 ? (
        <ErrorState message={error} onRetry={() => void loadRecords()} />
      ) : records.length === 0 ? (
        <EmptyState
          title="Nothing in your tracker yet."
          description="Explore founder matches, open a founder profile, and send your first test email from the draft panel."
          href="/matches"
          action="Explore matches"
        />
      ) : (
        <div className="space-y-4">
          {error && <ErrorState message={error} />}
          {records.map((item) => (
            <article
              key={item.founderId}
              aria-label={`Conversation with ${item.founderName}`}
              className="rounded-3xl border border-ink/10 bg-white/75 p-5 shadow-sm sm:p-7"
            >
              <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-xl font-bold text-ink">{item.founderName}</h2>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${getStatusBadgeClass(item.status)}`}
                    >
                      {item.status === 'Replied' ? (
                        <MessageSquareReply className="h-3.5 w-3.5" />
                      ) : (
                        <MailCheck className="h-3.5 w-3.5" />
                      )}
                      {formatStatusLabel(item.status)}
                    </span>
                  </div>
                  {(item.role || item.company) && (
                    <p className="mt-1 text-sm text-ink/60">
                      {[item.role, item.company].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  {item.recipientEmail && (
                    <p className="mt-1 text-xs text-ink/50">
                      Test email sent to: {item.recipientEmail}
                    </p>
                  )}
                </div>

                <a
                  href={`/people/${encodeURIComponent(item.founderId)}`}
                  className="inline-flex shrink-0 items-center gap-1.5 font-display text-sm font-bold text-ink hover:underline"
                >
                  View founder <ArrowUpRight className="h-4 w-4" />
                </a>
              </header>

              <div className="mt-5 space-y-3">
                <section className="ml-auto max-w-4xl rounded-2xl border border-lime/40 bg-lime/20 p-4 sm:p-5">
                  <div className="flex items-center gap-2 font-mono-display text-xs font-bold uppercase tracking-wider text-ink/55">
                    <MailCheck className="h-4 w-4" />
                    You · Sent test email
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-ink">
                    {item.subject || 'No subject recorded'}
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/75">
                    {item.body || 'Email content is not available for this record.'}
                  </p>
                </section>

                <section
                  aria-label={`Reply from ${item.founderName}`}
                  className="max-w-4xl rounded-2xl border border-ink/8 bg-cream/70 p-4 sm:p-5"
                >
                  <div className="flex items-center gap-2 font-mono-display text-xs font-bold uppercase tracking-wider text-ink/55">
                    <MessageSquareReply className="h-4 w-4" />
                    {item.replySnippet ? `${item.founderName} · Latest reply` : 'Founder reply'}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/75">
                    {item.replySnippet ||
                      (item.status === 'Replied'
                        ? 'A reply was found, but its preview is not available.'
                        : 'Waiting for a reply. Use “Check Gmail replies” to sync new messages.')}
                  </p>
                </section>
              </div>

              {item.updatedAt && (
                <p className="mt-4 text-xs text-ink/45">
                  Updated {new Date(item.updatedAt).toLocaleString()}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
