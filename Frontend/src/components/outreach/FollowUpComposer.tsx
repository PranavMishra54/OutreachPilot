import type { FormEvent } from 'react';
import { Loader2, Mail } from 'lucide-react';

type FollowUpComposerProps = {
  subject: string;
  body: string;
  recipientEmail: string;
  sending: boolean;
  error?: string;
  onChangeSubject: (value: string) => void;
  onChangeBody: (value: string) => void;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function FollowUpComposer({
  subject,
  body,
  recipientEmail,
  sending,
  error,
  onChangeSubject,
  onChangeBody,
  onCancel,
  onSubmit,
}: FollowUpComposerProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="mt-4 rounded-2xl border border-ink/15 bg-cream/90 p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/55">
          Compose New Email
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-semibold text-ink/60 hover:text-ink"
        >
          Cancel
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900"
        >
          {error}
        </p>
      )}

      <label className="mt-3 block">
        <span className="mb-1 block font-display text-xs font-bold text-ink/70">Subject</span>
        <input
          required
          value={subject}
          onChange={(event) => onChangeSubject(event.target.value)}
          className="w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2 text-sm text-ink focus:border-ink focus:outline-none"
        />
      </label>

      <label className="mt-3 block">
        <span className="mb-1 block font-display text-xs font-bold text-ink/70">Message</span>
        <textarea
          required
          rows={6}
          value={body}
          onChange={(event) => onChangeBody(event.target.value)}
          className="w-full resize-y rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-ink focus:outline-none"
        />
      </label>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-ink/55">Test mode: sends to {recipientEmail}</span>
        <button
          type="submit"
          disabled={sending}
          className="btn-primary px-5 py-2 text-xs disabled:opacity-60"
        >
          {sending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Mail className="h-3.5 w-3.5 text-lime" />
              Send via Gmail
            </>
          )}
        </button>
      </div>
    </form>
  );
}
