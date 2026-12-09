import { MailCheck, MessageSquareReply } from 'lucide-react';
import type { OutreachRecord, ThreadMessage } from '@/lib/api';

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function cleanReplyText(raw: string): string {
  const decoded = decodeHtmlEntities(raw).replace(/\r\n/g, '\n');
  const withoutInlineQuote = decoded.replace(
    /\s+On\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s+.+?\s+wrote:[\s\S]*$/i,
    ''
  );
  return withoutInlineQuote
    .split('\n')
    .filter((line) => !line.trim().startsWith('>'))
    .join('\n')
    .trim();
}

type ConversationThreadProps = {
  item: OutreachRecord;
  threadMessages?: ThreadMessage[];
  scrollRef: (el: HTMLDivElement | null) => void;
};

export default function ConversationThread({
  item,
  threadMessages,
  scrollRef,
}: ConversationThreadProps) {
  return (
    <div ref={scrollRef} className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
      {threadMessages?.length ? (
        threadMessages.map((msg) =>
          msg.direction === 'sent' ? (
            <section
              key={msg.id}
              className="ml-auto max-w-4xl rounded-2xl border border-lime/40 bg-lime/20 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-display text-xs font-bold uppercase tracking-wider text-ink/55">
                <span className="flex items-center gap-2">
                  <MailCheck className="h-4 w-4" />
                  You · Sent email
                </span>
                {msg.date && (
                  <span className="text-[11px] font-normal normal-case text-ink/45">
                    {new Date(msg.date).toLocaleString()}
                  </span>
                )}
              </div>
              <h3 className="mt-3 font-display text-base font-bold text-ink">
                {msg.subject || item.subject || 'No subject recorded'}
              </h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/75">
                {cleanReplyText(msg.body) || item.body}
              </p>
            </section>
          ) : (
            <section
              key={msg.id}
              aria-label={`Reply from ${item.founderName}`}
              className="max-w-4xl rounded-2xl border border-ink/10 bg-cream/80 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-display text-xs font-bold uppercase tracking-wider text-ink/55">
                <span className="flex items-center gap-2">
                  <MessageSquareReply className="h-4 w-4" />
                  {item.founderName} · Reply
                </span>
                {msg.date && (
                  <span className="text-[11px] font-normal normal-case text-ink/45">
                    {new Date(msg.date).toLocaleString()}
                  </span>
                )}
              </div>
              <h3 className="mt-3 font-display text-base font-bold text-ink">
                {msg.subject || `Re: ${item.subject || 'Outreach'}`}
              </h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/75">
                {cleanReplyText(msg.body) || 'Reply received.'}
              </p>
            </section>
          )
        )
      ) : (
        <>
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
            className="max-w-4xl rounded-2xl border border-ink/10 bg-cream/80 p-4 sm:p-5"
          >
            <div className="flex items-center gap-2 font-mono-display text-xs font-bold uppercase tracking-wider text-ink/55">
              <MessageSquareReply className="h-4 w-4" />
              {item.replySnippet ? `${item.founderName} · Latest reply` : 'Founder reply'}
            </div>
            {item.replySnippet && (
              <h3 className="mt-3 font-display text-base font-bold text-ink">
                Re: {item.subject || 'Outreach'}
              </h3>
            )}
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/75">
              {item.replySnippet
                ? cleanReplyText(item.replySnippet)
                : item.status === 'Replied'
                  ? 'A reply was found, but its preview is not available.'
                  : 'Waiting for a reply. New messages sync automatically when you open this page.'}
            </p>
          </section>
        </>
      )}
    </div>
  );
}
