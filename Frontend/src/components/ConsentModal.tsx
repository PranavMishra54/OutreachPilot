import { useState } from 'react';
import { BarChart3, Loader2, Mail, ShieldCheck } from 'lucide-react';

type ConsentModalProps = {
  open: boolean;
  initialSendConsent?: boolean;
  initialTrackConsent?: boolean;
  onConfirm: (consent: { emailSendConsent: boolean; emailTrackConsent: boolean }) => Promise<void>;
  onSkip?: () => void;
};

export default function ConsentModal({
  open,
  initialSendConsent = true,
  initialTrackConsent = true,
  onConfirm,
  onSkip,
}: ConsentModalProps) {
  const [emailSendConsent, setEmailSendConsent] = useState(initialSendConsent);
  const [emailTrackConsent, setEmailTrackConsent] = useState(initialTrackConsent);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleConfirm = async () => {
    setSaving(true);
    setError(null);
    try {
      await onConfirm({ emailSendConsent, emailTrackConsent });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save consent preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl border border-ink/10 bg-cream p-6 shadow-2xl sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-lime/60 px-3 py-1 font-mono-display text-xs font-bold uppercase tracking-wider text-ink">
          <ShieldCheck className="h-3.5 w-3.5" />
          First-Time Setup &amp; Consent
        </div>

        <h2 id="consent-modal-title" className="mt-4 font-display text-2xl font-bold text-ink">
          Allow Gmail outreach &amp; email tracking?
        </h2>
        <p className="mt-2 font-inter text-sm leading-relaxed text-ink/70">
          Before you start reaching out to founders, choose how OutreachPilot can send and track
          emails on your behalf. You can update these permissions anytime.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            {error}
          </div>
        )}

        <div className="mt-5 space-y-3">
          <label className="flex cursor-pointer items-start gap-3.5 rounded-2xl border border-ink/10 bg-white/75 p-4 transition-colors hover:border-ink/25">
            <input
              type="checkbox"
              checked={emailSendConsent}
              onChange={(event) => setEmailSendConsent(event.target.checked)}
              className="mt-1 h-4 w-4 accent-ink"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-ink">
                <Mail className="h-4 w-4 text-ink/60" />
                Allow sending Gmail on my behalf
              </div>
              <p className="mt-1 font-inter text-xs leading-relaxed text-ink/65">
                Lets OutreachPilot automatically send outreach emails from your connected Gmail
                account when you click <strong>Send email</strong> in Matches.
              </p>
            </div>
          </label>

          <label className="flex cursor-pointer items-start gap-3.5 rounded-2xl border border-ink/10 bg-white/75 p-4 transition-colors hover:border-ink/25">
            <input
              type="checkbox"
              checked={emailTrackConsent}
              onChange={(event) => setEmailTrackConsent(event.target.checked)}
              className="mt-1 h-4 w-4 accent-ink"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-ink">
                <BarChart3 className="h-4 w-4 text-ink/60" />
                Track emails sent by this project
              </div>
              <p className="mt-1 font-inter text-xs leading-relaxed text-ink/65">
                Records sent outreach in your Outreach tracker and logs anonymized send events in
                Google Analytics.
              </p>
            </div>
          </label>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {onSkip && (
            <button
              type="button"
              disabled={saving}
              onClick={onSkip}
              className="btn-outline justify-center disabled:opacity-60"
            >
              Not now
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleConfirm()}
            className="btn-primary justify-center disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save &amp; continue
          </button>
        </div>
      </div>
    </div>
  );
}
