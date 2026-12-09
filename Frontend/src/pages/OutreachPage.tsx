import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  MailCheck,
  MessageSquareReply,
  Sparkles,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState, PageHeading } from '@/components/AsyncState';
import ConsentModal from '@/components/ConsentModal';
import ConversationThread from '@/components/outreach/ConversationThread';
import FollowUpComposer from '@/components/outreach/FollowUpComposer';
import { useAuth } from '@/hooks/useAuth';
import { useGmailOutreach } from '@/hooks/useGmailOutreach';
import { trackConsentUpdated, trackEmailReplyReceived } from '@/lib/analytics';
import {
  checkGmailReplies,
  fetchOutreachRecords,
  fetchProfile,
  type OutreachRecord,
  type ThreadMessage,
  type UserProfile,
} from '@/lib/api';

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

const SEEN_REPLIES_STORAGE_KEY = 'outreachpilot.outreach.seen_replies';
const THREAD_CACHE_STORAGE_KEY = 'outreachpilot.outreach.thread_messages';

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === 'object' && parsed !== null ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

function buildFollowUpDraft(
  item: OutreachRecord,
  profile: UserProfile | null,
  fallbackName: string
): { subject: string; body: string } {
  const firstName = item.founderName.trim().split(/\s+/)[0] || item.founderName;
  const senderName = profile?.name?.trim() || fallbackName || 'A candidate';
  const baseSubject = item.subject?.trim() || `Connecting regarding ${item.company || item.founderName}`;
  const subject = /^re:/i.test(baseSubject) ? baseSubject : `Re: ${baseSubject}`;

  const body =
    item.status === 'Replied'
      ? `Hi ${firstName},\n\nThank you for getting back to me! I really appreciate your response regarding ${item.company || 'your team'}.\n\nI would love to stay in touch and share any details you need.\n\nBest regards,\n${senderName}`
      : `Hi ${firstName},\n\nFollowing up on my earlier note regarding ${item.company || 'your team'}. I would still love to connect for a quick 15-minute chat whenever you have a moment.\n\nBest regards,\n${senderName}`;

  return { subject, body };
}

export default function OutreachPage() {
  const {
    user,
    backendUser,
    gmailAccessToken,
    loading: authLoading,
    connectGmailAccess,
    updateEmailConsent,
  } = useAuth();
  const { sendEmail } = useGmailOutreach();

  const [records, setRecords] = useState<OutreachRecord[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [threadMessagesByFounderId, setThreadMessagesByFounderId] = useState<
    Record<string, ThreadMessage[]>
  >(() => readJsonStorage(THREAD_CACHE_STORAGE_KEY, {}));
  const [gmailSyncNeeded, setGmailSyncNeeded] = useState(false);
  const [expandedByFounderId, setExpandedByFounderId] = useState<Record<string, boolean>>({});
  const [composerOpenByFounderId, setComposerOpenByFounderId] = useState<Record<string, boolean>>({});
  const [draftByFounderId, setDraftByFounderId] = useState<
    Record<string, { subject: string; body: string }>
  >({});
  const [sendingFounderId, setSendingFounderId] = useState<string | null>(null);
  const [sendErrorByFounderId, setSendErrorByFounderId] = useState<Record<string, string>>({});
  const [sentNoticeByFounderId, setSentNoticeByFounderId] = useState<Record<string, string>>({});
  const [pendingConsentItem, setPendingConsentItem] = useState<OutreachRecord | null>(null);
  const [seenReplies, setSeenReplies] = useState<Record<string, string>>(() =>
    readJsonStorage(SEEN_REPLIES_STORAGE_KEY, {})
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const conversationScrollRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const scrollConversationToBottom = useCallback((founderId: string) => {
    requestAnimationFrame(() => {
      const container = conversationScrollRefs.current[founderId];
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });
  }, []);

  const loadRecords = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      if (gmailAccessToken) {
        try {
          const result = await checkGmailReplies(gmailAccessToken);
          setGmailSyncNeeded(false);
          if (result.newRepliesCount > 0 && backendUser?.email_track_consent) {
            trackEmailReplyReceived({ newRepliesCount: result.newRepliesCount });
          }
          if (Array.isArray(result.replies)) {
            setThreadMessagesByFounderId((prev) => {
              const next = { ...prev };
              for (const reply of result.replies) {
                if (Array.isArray(reply.messages) && reply.messages.length > 0) {
                  next[reply.founderId] = reply.messages;
                }
              }
              writeJsonStorage(THREAD_CACHE_STORAGE_KEY, next);
              return next;
            });
          }
        } catch {
          setGmailSyncNeeded(true);
        }
      } else {
        setGmailSyncNeeded(true);
      }

      const [list, userProfile] = await Promise.all([
        fetchOutreachRecords(),
        fetchProfile().catch(() => null),
      ]);
      setRecords(list);
      setProfile(userProfile);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load outreach records.');
    } finally {
      setLoading(false);
    }
  }, [user, gmailAccessToken, backendUser]);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadRecords();
  }, [authLoading, user, loadRecords]);

  useEffect(() => {
    for (const [founderId, isOpen] of Object.entries(expandedByFounderId)) {
      if (isOpen) {
        scrollConversationToBottom(founderId);
      }
    }
  }, [expandedByFounderId, threadMessagesByFounderId, scrollConversationToBottom]);

  const markReplySeen = useCallback((item: OutreachRecord) => {
    if (item.status !== 'Replied') return;
    const signature = `${item.status}::${item.replySnippet || ''}`;
    setSeenReplies((prev) => {
      if (prev[item.founderId] === signature) return prev;
      const next = { ...prev, [item.founderId]: signature };
      writeJsonStorage(SEEN_REPLIES_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const toggleConversation = (item: OutreachRecord) => {
    setExpandedByFounderId((prev) => {
      const nextOpen = !prev[item.founderId];
      if (nextOpen) markReplySeen(item);
      return { ...prev, [item.founderId]: nextOpen };
    });
  };

  const openConversationFromNotification = (item: OutreachRecord) => {
    markReplySeen(item);
    setExpandedByFounderId((prev) => ({ ...prev, [item.founderId]: true }));
  };

  const openComposer = (item: OutreachRecord) => {
    markReplySeen(item);
    setExpandedByFounderId((prev) => ({ ...prev, [item.founderId]: true }));
    setDraftByFounderId((prev) => ({
      ...prev,
      [item.founderId]:
        prev[item.founderId] ||
        buildFollowUpDraft(item, profile, backendUser?.full_name || user?.displayName || ''),
    }));
    setComposerOpenByFounderId((prev) => ({ ...prev, [item.founderId]: true }));
    setSendErrorByFounderId((prev) => {
      const next = { ...prev };
      delete next[item.founderId];
      return next;
    });
  };

  const executeSendNewMail = async (item: OutreachRecord, trackConsentOverride?: boolean) => {
    const draft =
      draftByFounderId[item.founderId] ||
      buildFollowUpDraft(item, profile, backendUser?.full_name || user?.displayName || '');

    setSendingFounderId(item.founderId);
    setSendErrorByFounderId((prev) => {
      const next = { ...prev };
      delete next[item.founderId];
      return next;
    });

    try {
      const { toEmail, response } = await sendEmail({
        founderId: item.founderId,
        founderName: item.founderName,
        company: item.company,
        sector: item.sector,
        subject: draft.subject,
        body: draft.body,
        threadId: item.gmailThreadId || undefined,
        trackConsentOverride,
      });

      const newSentMessage: ThreadMessage = {
        id: response.messageId || `sent-${Date.now()}`,
        direction: 'sent',
        from: toEmail,
        subject: draft.subject,
        date: new Date().toISOString(),
        body: draft.body,
      };

      setThreadMessagesByFounderId((prev) => {
        const existing = prev[item.founderId];
        let updated: Record<string, ThreadMessage[]>;
        if (existing && existing.length > 0) {
          updated = { ...prev, [item.founderId]: [...existing, newSentMessage] };
        } else {
          const seeded: ThreadMessage[] = [
            {
              id: item.gmailMessageId || `initial-sent-${item.founderId}`,
              direction: 'sent',
              from: toEmail,
              subject: item.subject || 'Outreach',
              date: '',
              body: item.body || '',
            },
          ];
          if (item.replySnippet) {
            seeded.push({
              id: `initial-reply-${item.founderId}`,
              direction: 'received',
              from: item.founderName,
              subject: `Re: ${item.subject || 'Outreach'}`,
              date: item.updatedAt || '',
              body: item.replySnippet,
            });
          }
          seeded.push(newSentMessage);
          updated = { ...prev, [item.founderId]: seeded };
        }
        writeJsonStorage(THREAD_CACHE_STORAGE_KEY, updated);
        return updated;
      });

      setSentNoticeByFounderId((prev) => ({
        ...prev,
        [item.founderId]: `New email sent to ${toEmail}.`,
      }));
      setComposerOpenByFounderId((prev) => ({ ...prev, [item.founderId]: false }));
      setDraftByFounderId((prev) => {
        const next = { ...prev };
        delete next[item.founderId];
        return next;
      });
      await loadRecords();
    } catch (cause) {
      setSendErrorByFounderId((prev) => ({
        ...prev,
        [item.founderId]: cause instanceof Error ? cause.message : 'Failed to send email.',
      }));
    } finally {
      setSendingFounderId(null);
    }
  };

  const handleComposeSubmit = (event: FormEvent<HTMLFormElement>, item: OutreachRecord) => {
    event.preventDefault();
    if (!backendUser?.email_send_consent) {
      setPendingConsentItem(item);
      return;
    }
    void executeSendNewMail(item);
  };

  const handleConsentConfirm = async (consent: {
    emailSendConsent: boolean;
    emailTrackConsent: boolean;
  }) => {
    await updateEmailConsent(consent.emailSendConsent, consent.emailTrackConsent);
    trackConsentUpdated(consent);
    const targetItem = pendingConsentItem;
    setPendingConsentItem(null);
    if (targetItem && consent.emailSendConsent) {
      await executeSendNewMail(targetItem, consent.emailTrackConsent);
    } else if (targetItem && !consent.emailSendConsent) {
      setSendErrorByFounderId((prev) => ({
        ...prev,
        [targetItem.founderId]: 'Enable "Allow sending Gmail on my behalf" to send emails.',
      }));
    }
  };

  const unreadRepliesCount = records.filter((item) => {
    if (item.status !== 'Replied') return false;
    const signature = `${item.status}::${item.replySnippet || ''}`;
    return seenReplies[item.founderId] !== signature;
  }).length;

  return (
    <main className="mx-auto max-w-7xl px-5 pb-20 pt-32 sm:px-8 sm:pb-28 sm:pt-40">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeading
          title="Keep every conversation in view."
          description="Track emails sent via Gmail from OutreachPilot and sync replies directly from your inbox."
        />

        {user && unreadRepliesCount > 0 && (
          <div className="mb-10 shrink-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-lime px-4 py-2.5 font-display text-xs font-bold text-ink">
              <Bell className="h-4 w-4" />
              {unreadRepliesCount} new {unreadRepliesCount === 1 ? 'reply' : 'replies'}
            </span>
          </div>
        )}
      </div>

      {user && gmailSyncNeeded && records.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-white/75 px-4 py-3 text-sm text-ink">
          <span className="text-ink/75">
            Connect Google Gmail to load your full conversation history and latest replies.
          </span>
          <button
            type="button"
            onClick={() => void connectGmailAccess()}
            className="btn-primary px-4 py-2 text-xs"
          >
            Connect Gmail
          </button>
        </div>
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
          {records.map((item) => {
            const isExpanded = Boolean(expandedByFounderId[item.founderId]);
            const signature = `${item.status}::${item.replySnippet || ''}`;
            const hasUnreadReply =
              item.status === 'Replied' && seenReplies[item.founderId] !== signature;
            const threadMessages = threadMessagesByFounderId[item.founderId];
            const replyCount = threadMessages
              ? threadMessages.filter((m) => m.direction === 'received').length
              : item.status === 'Replied'
                ? 1
                : 0;

            return (
              <article
                key={item.founderId}
                aria-label={`Conversation with ${item.founderName}`}
                className="rounded-3xl border border-ink/10 bg-white/75 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-7"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => toggleConversation(item)}
                    aria-expanded={isExpanded}
                    className="min-w-0 flex-1 text-left"
                  >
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
                    <p className="mt-1 truncate text-xs text-ink/55">
                      Subject: {item.subject || 'No subject recorded'}
                      {item.recipientEmail ? ` · To: ${item.recipientEmail}` : ''}
                    </p>
                  </button>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openConversationFromNotification(item)}
                      title={
                        hasUnreadReply
                          ? 'New reply received — click to view'
                          : replyCount > 0
                            ? 'Reply seen — click to view conversation'
                            : 'No replies yet'
                      }
                      className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-display text-xs font-bold transition-all ${
                        hasUnreadReply
                          ? 'bg-lime text-ink shadow-sm hover:brightness-95'
                          : replyCount > 0
                            ? 'border border-ink/15 bg-cream/80 text-ink/70 hover:border-ink/30 hover:text-ink'
                            : 'border border-ink/10 bg-cream/60 text-ink/50 hover:text-ink/75'
                      }`}
                    >
                      {hasUnreadReply ? (
                        <>
                          <Bell className="h-3.5 w-3.5" />
                          <span>New reply</span>
                          <span className="h-2 w-2 rounded-full bg-ink" />
                        </>
                      ) : replyCount > 0 ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Seen</span>
                        </>
                      ) : (
                        <>
                          <Bell className="h-3.5 w-3.5" />
                          <span>No replies</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleConversation(item)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3.5 py-2 font-display text-xs font-bold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-cream"
                    >
                      <span>{isExpanded ? 'Hide' : 'Conversation'}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <a
                      href={`/people/${encodeURIComponent(item.founderId)}`}
                      className="inline-flex items-center gap-1 font-display text-xs font-bold text-ink/75 hover:text-ink hover:underline"
                    >
                      View founder <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-5 space-y-3 border-t border-ink/8 pt-5">
                    <ConversationThread
                      item={item}
                      threadMessages={threadMessages}
                      scrollRef={(el) => {
                        conversationScrollRefs.current[item.founderId] = el;
                      }}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      {item.updatedAt ? (
                        <p className="text-xs text-ink/45">
                          Updated {new Date(item.updatedAt).toLocaleString()}
                        </p>
                      ) : (
                        <span />
                      )}

                      {!composerOpenByFounderId[item.founderId] && (
                        <button
                          type="button"
                          onClick={() => openComposer(item)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 font-display text-xs font-bold text-cream transition-colors hover:bg-ink/85"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-lime" />
                          <span>Generate</span>
                        </button>
                      )}
                    </div>

                    {sentNoticeByFounderId[item.founderId] && (
                      <p
                        role="status"
                        className="flex items-center gap-2 rounded-2xl bg-lime/45 px-4 py-3 text-xs font-medium text-ink"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{sentNoticeByFounderId[item.founderId]}</span>
                      </p>
                    )}

                    {composerOpenByFounderId[item.founderId] && (
                      <FollowUpComposer
                        subject={draftByFounderId[item.founderId]?.subject || ''}
                        body={draftByFounderId[item.founderId]?.body || ''}
                        recipientEmail={backendUser?.email || user?.email || ''}
                        sending={sendingFounderId === item.founderId}
                        error={sendErrorByFounderId[item.founderId]}
                        onChangeSubject={(value) =>
                          setDraftByFounderId((prev) => ({
                            ...prev,
                            [item.founderId]: {
                              subject: value,
                              body: prev[item.founderId]?.body || '',
                            },
                          }))
                        }
                        onChangeBody={(value) =>
                          setDraftByFounderId((prev) => ({
                            ...prev,
                            [item.founderId]: {
                              subject: prev[item.founderId]?.subject || '',
                              body: value,
                            },
                          }))
                        }
                        onCancel={() =>
                          setComposerOpenByFounderId((prev) => ({
                            ...prev,
                            [item.founderId]: false,
                          }))
                        }
                        onSubmit={(event) => handleComposeSubmit(event, item)}
                      />
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ConsentModal
        open={Boolean(pendingConsentItem)}
        initialSendConsent={true}
        initialTrackConsent={backendUser?.email_track_consent ?? true}
        onConfirm={handleConsentConfirm}
        onSkip={() => setPendingConsentItem(null)}
      />
    </main>
  );
}
