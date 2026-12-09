import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Loader2,
  Mail,
  UserRound,
} from 'lucide-react';
import { PageHeading } from '@/components/AsyncState';
import { useAuth } from '@/hooks/useAuth';
import { fetchProfile, saveProfile, type SaveProfilePayload } from '@/lib/api';

const emptyForm: SaveProfilePayload = {
  name: '',
  email: '',
  education: '',
  companies: '',
  skills: '',
  interests: '',
  goal: '',
  background: '',
};

const inputClass =
  'w-full rounded-full border border-ink/15 bg-white px-5 py-3 font-inter text-sm text-ink placeholder:text-ink/35 transition-colors focus:border-2 focus:border-ink focus:outline-none';

export default function ProfilePage() {
  const { user, backendUser, loading: authLoading } = useAuth();
  const [form, setForm] = useState<SaveProfilePayload>(emptyForm);
  const [resumeUrl, setResumeUrl] = useState<string>('');
  const [resumeFileName, setResumeFileName] = useState<string>('');
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setForm(emptyForm);
      setResumeUrl('');
      setResumeFileName('');
      setLoadingProfile(false);
      return;
    }

    let active = true;
    setLoadingProfile(true);
    setError(null);

    fetchProfile()
      .then((savedProfile) => {
        if (!active) return;
        if (savedProfile) {
          setForm({
            name: savedProfile.name || '',
            email: savedProfile.email || '',
            education: savedProfile.education || '',
            companies: savedProfile.companies || '',
            skills: savedProfile.skills || '',
            interests: savedProfile.interests || '',
            goal: savedProfile.goal || '',
            background: savedProfile.background || '',
          });
          setResumeUrl(savedProfile.resume_url || '');
          setResumeFileName(savedProfile.resume_file_name || '');
        } else {
          setForm(emptyForm);
          setResumeUrl('');
          setResumeFileName('');
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error && err.message
              ? err.message
              : 'Could not load your profile. Please try again.'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [user, retryCount]);

  const updateField = (field: keyof SaveProfilePayload, value: string) => {
    setSaveNotice(null);
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;

    setSaving(true);
    setError(null);
    setSaveNotice(null);

    try {
      const updated = await saveProfile(form);
      setForm({
        name: updated.name || '',
        email: updated.email || '',
        education: updated.education || '',
        companies: updated.companies || '',
        skills: updated.skills || '',
        interests: updated.interests || '',
        goal: updated.goal || '',
        background: updated.background || '',
      });
      setSaveNotice('Profile updated successfully.');
    } catch (err: unknown) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save your profile changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  const displayName =
    form.name || backendUser?.full_name || user?.displayName || 'Your profile';
  const displayEmail = form.email || backendUser?.email || user?.email || '';
  const avatarUrl = backendUser?.avatar_url || user?.photoURL || '';

  return (
    <main className="mx-auto max-w-7xl px-5 pb-20 pt-32 sm:px-8 sm:pb-28 sm:pt-40">
      <PageHeading
        title="Your profile"
        description="View and update your profile setup details anytime."
      />

      {authLoading || loadingProfile ? (
        <div className="flex items-center justify-center gap-3 rounded-3xl border border-ink/10 bg-white/75 p-10 text-sm text-ink/65">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading your profile...
        </div>
      ) : !user ? (
        <section className="rounded-3xl border border-ink/10 bg-white/75 p-8 text-center shadow-sm">
          <UserRound className="mx-auto h-8 w-8 text-ink/50" />
          <h2 className="mt-4 font-display text-xl font-bold text-ink">Sign in to view your profile</h2>
          <p className="mt-2 font-inter text-sm text-ink/65">
            Your account and saved background details will appear here.
          </p>
          <a href="/login?redirect=%2Fprofile" className="btn-primary mt-6 inline-flex px-6 py-3">
            Sign in with Google
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </section>
      ) : (
        <div className="space-y-6">
          <section className="flex flex-col gap-5 rounded-3xl border border-ink/10 bg-white/75 p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex min-w-0 items-center gap-4">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-16 w-16 shrink-0 rounded-full border border-ink/10 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink font-display text-2xl font-bold text-lime">
                  {displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="truncate font-display text-2xl font-bold text-ink">{displayName}</h2>
                {displayEmail && (
                  <p className="mt-1 flex items-center gap-2 truncate font-inter text-sm text-ink/60">
                    <Mail className="h-4 w-4 shrink-0" />
                    {displayEmail}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {resumeUrl && (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2.5 font-inter text-xs font-semibold text-ink transition-colors hover:border-ink/35"
                >
                  <FileText className="h-4 w-4" />
                  {resumeFileName || 'View resume'}
                </a>
              )}
              <a href="/resume" className="btn-outline px-5 py-2.5 text-xs">
                {resumeUrl ? 'Update resume' : 'Upload resume'}
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </section>

          {error && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          )}

          {saveNotice && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-2xl bg-lime/45 px-4 py-3 text-sm font-medium text-ink"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{saveNotice}</span>
            </p>
          )}

          <form
            onSubmit={(event) => void handleSubmit(event)}
            className="space-y-5 rounded-3xl border border-ink/10 bg-white/75 p-6 shadow-sm sm:p-8"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-ink">Profile setup details</h2>
              <p className="mt-1 font-inter text-xs text-ink/55">
                Leave any field blank if you don’t want to provide it, or update your details and
                save.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block font-display text-sm font-bold text-ink">Full name</span>
                <input
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  placeholder="Enter your full name"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 block font-display text-sm font-bold text-ink">Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => updateField('email', event.target.value)}
                  placeholder="Enter your email"
                  className={inputClass}
                />
              </label>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block font-display text-sm font-bold text-ink">Education</span>
                <input
                  value={form.education}
                  onChange={(event) => updateField('education', event.target.value)}
                  placeholder="e.g. B.Tech IT, IIT Roorkee"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 block font-display text-sm font-bold text-ink">
                  Past companies
                </span>
                <input
                  value={form.companies}
                  onChange={(event) => updateField('companies', event.target.value)}
                  placeholder="e.g. Razorpay, Zerodha"
                  className={inputClass}
                />
              </label>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block font-display text-sm font-bold text-ink">Skills</span>
                <input
                  value={form.skills}
                  onChange={(event) => updateField('skills', event.target.value)}
                  placeholder="e.g. React, TypeScript, Node.js, Python"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 block font-display text-sm font-bold text-ink">
                  Interests / Sectors
                </span>
                <input
                  value={form.interests}
                  onChange={(event) => updateField('interests', event.target.value)}
                  placeholder="e.g. fintech, edtech, consumer"
                  className={inputClass}
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-2 block font-display text-sm font-bold text-ink">
                What opportunity are you looking for?
              </span>
              <input
                value={form.goal}
                onChange={(event) => updateField('goal', event.target.value)}
                placeholder="e.g. Software Engineering Intern / Product Role"
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-2 block font-display text-sm font-bold text-ink">Background</span>
              <textarea
                rows={4}
                value={form.background}
                onChange={(event) => updateField('background', event.target.value)}
                placeholder="Share a short summary of your experience..."
                className="w-full resize-y rounded-3xl border border-ink/15 bg-white px-5 py-4 font-inter text-sm leading-relaxed text-ink placeholder:text-ink/35 transition-colors focus:border-2 focus:border-ink focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-7 py-3 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save changes'
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
