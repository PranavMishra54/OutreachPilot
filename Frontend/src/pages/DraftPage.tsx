import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { ErrorState, LoadingState, PageHeading } from '@/components/AsyncState';
import { getLocalDrafts, saveLocalDraft, type OutreachDraft } from '@/data/mockData';

export default function DraftPage({ id }: { id: string }) {
  const [draft, setDraft] = useState<OutreachDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedDraft = getLocalDrafts().find((item) => item.id === id);
      if (!savedDraft) {
        setError('This sample draft could not be found.');
      } else {
        setDraft(savedDraft);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load this draft.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const saveDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      saveLocalDraft(draft);
      setNotice('Draft saved in this browser.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save this draft locally.');
    } finally {
      setSaving(false);
    }
  };

  const copyDraft = async () => {
    if (!draft) return;
    setCopying(true);
    setError(null);
    setNotice(null);
    try {
      await navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`);
      setNotice('Draft copied to your clipboard. Nothing was sent.');
    } catch {
      setError('Clipboard access is unavailable. You can still select and copy the draft manually.');
    } finally {
      setCopying(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-5 pb-20 pt-32 sm:px-8 sm:pb-28 sm:pt-40">
      <PageHeading
        eyebrow="/ OUTREACH DRAFT"
        title={draft ? `A note for ${draft.founderName}.` : 'Make it sound like you.'}
        description="Edit this sample message and save it in your browser. This frontend demo does not send emails."
      />
      {loading ? (
        <LoadingState label="Loading your draft…" />
      ) : error && !draft ? (
        <ErrorState message={error} />
      ) : draft ? (
        <form onSubmit={saveDraft} className="max-w-3xl space-y-5 rounded-3xl border border-ink/8 bg-white/50 p-6 sm:p-9">
          {error && <ErrorState message={error} />}
          {notice && (
            <p role="status" className="flex items-center gap-2 rounded-xl bg-lime/40 p-3 text-sm text-ink">
              <Check className="h-4 w-4" />
              {notice}
            </p>
          )}
          <label className="block">
            <span className="mb-2 block font-display text-sm font-bold text-ink">Subject</span>
            <input
              required
              value={draft.subject}
              onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
              className="w-full rounded-xl border-2 border-ink/10 bg-cream px-4 py-3 focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-2 block font-display text-sm font-bold text-ink">Message</span>
            <textarea
              required
              rows={12}
              value={draft.body}
              onChange={(event) => setDraft({ ...draft, body: event.target.value })}
              className="w-full resize-y rounded-xl border-2 border-ink/10 bg-cream px-4 py-3 leading-relaxed focus:border-ink focus:outline-none"
            />
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="submit" disabled={saving} className="btn-primary justify-center disabled:opacity-60">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save draft locally
            </button>
            <button type="button" onClick={() => void copyDraft()} disabled={copying} className="btn-outline justify-center disabled:opacity-60">
              {copying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
              Copy draft
            </button>
          </div>
        </form>
      ) : null}
    </main>
  );
}
