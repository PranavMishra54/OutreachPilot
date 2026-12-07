import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, FileText, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { fetchProfile, saveProfile } from '@/lib/api';
import { navigate } from '@/lib/navigation';

type ProfileForm = {
  name: string;
  email: string;
  education: string;
  companies: string;
  skills: string;
  interests: string;
  goal: string;
  background: string;
};

const emptyProfile: ProfileForm = {
  name: '',
  email: '',
  education: '',
  companies: '',
  skills: '',
  interests: '',
  goal: '',
  background: '',
};

export default function StartPage() {
  const { user, backendUser } = useAuth();
  const [profile, setProfile] = useState<ProfileForm>(emptyProfile);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);

  useEffect(() => {
    const authName = backendUser?.full_name || user?.displayName || '';
    const authEmail = backendUser?.email || user?.email || '';
    if (!authName && !authEmail) return;

    setProfile((current) => ({
      ...current,
      name: current.name || authName,
      email: current.email || authEmail,
    }));
  }, [user, backendUser]);

  useEffect(() => {
    if (!user) {
      setResumeUrl(null);
      setResumeFileName(null);
      try {
        const cached = window.localStorage.getItem('outreachpilot.demo.profile');
        if (cached) {
          const parsed = JSON.parse(cached) as Partial<ProfileForm>;
          setProfile((current) => ({
            ...current,
            ...parsed,
          }));
        }
      } catch {
        // Ignore invalid local storage
      }
      return;
    }

    let active = true;
    setLoadingProfile(true);

    fetchProfile()
      .then((saved) => {
        if (!active || !saved) return;
        setProfile((current) => ({
          name: saved.name || current.name,
          email: saved.email || current.email,
          education: saved.education || '',
          companies: saved.companies || '',
          skills: saved.skills || '',
          interests: saved.interests || '',
          goal: saved.goal || '',
          background: saved.background || '',
        }));
        if (saved.resume_url) {
          setResumeUrl(saved.resume_url);
          setResumeFileName(saved.resume_file_name || 'Resume');
        }
      })
      .catch(() => {
        // Non-blocking if profile doesn't exist yet
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const updateProfile = (field: keyof ProfileForm, value: string) => {
    setProfile((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaving(true);

    try {
      if (user) {
        await saveProfile(profile);
      }

      try {
        window.localStorage.setItem('outreachpilot.demo.profile', JSON.stringify(profile));
      } catch {
        // Ignore localStorage failures when backend save succeeded
      }

      navigate('/matches');
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save your profile. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-full border border-ink/15 bg-white px-5 py-3.5 font-inter text-sm text-ink placeholder:text-ink/35 transition-colors focus:border-2 focus:border-ink focus:outline-none';

  return (
    <main className="mx-auto max-w-screen-2xl px-5 pb-16 pt-24 sm:px-8 sm:pb-20 sm:pt-28">
      <header className="mx-auto mb-8 max-w-4xl text-center">
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          Tell us about yourself.
        </h1>
        <p className="mt-4 font-inter text-lg leading-relaxed text-ink/65">
          Share your background, skills, and the opportunity you’re targeting so we can match you with the right founders.
        </p>
      </header>

      {user && (
        <div className="mx-auto mb-5 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-white/70 px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-sm text-ink/80">
            <FileText className="h-4 w-4 text-ink" />
            {loadingProfile ? (
              <span>Loading your saved profile...</span>
            ) : resumeUrl ? (
              <span>
                Resume attached: <strong>{resumeFileName}</strong>
              </span>
            ) : (
              <span>No resume uploaded yet.</span>
            )}
          </div>
          <a href="/resume" className="font-display text-xs font-bold text-ink hover:underline">
            {resumeUrl ? 'Update resume' : 'Upload resume'}
          </a>
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="mx-auto max-w-5xl space-y-5 rounded-3xl border border-ink/10 bg-white/75 p-6 shadow-sm sm:p-8"
      >
        {error && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            {error}
          </p>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block font-display text-sm font-bold text-ink">
              Full Name *
            </span>
            <input
              required
              value={profile.name}
              onChange={(event) => updateProfile('name', event.target.value)}
              placeholder="e.g. Prateek Khare"
              className={inputClass}
              autoComplete="name"
            />
          </label>

          <label className="block">
            <span className="mb-2 block font-display text-sm font-bold text-ink">
              Your Email (for Gmail test sends) *
            </span>
            <input
              required
              type="email"
              value={profile.email}
              onChange={(event) => updateProfile('email', event.target.value)}
              placeholder="e.g. you@gmail.com"
              className={inputClass}
              autoComplete="email"
            />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block font-display text-sm font-bold text-ink">
              Education
            </span>
            <input
              value={profile.education}
              onChange={(event) => updateProfile('education', event.target.value)}
              placeholder="e.g. IIT Roorkee, IIT BHU"
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="mb-2 block font-display text-sm font-bold text-ink">
              Past Companies
            </span>
            <input
              value={profile.companies}
              onChange={(event) => updateProfile('companies', event.target.value)}
              placeholder="e.g. Razorpay, Zerodha"
              className={inputClass}
            />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block font-display text-sm font-bold text-ink">
              Skills (comma-separated) *
            </span>
            <input
              required
              value={profile.skills}
              onChange={(event) => updateProfile('skills', event.target.value)}
              placeholder="e.g. react, fintech, payments, api, engineering"
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="mb-2 block font-display text-sm font-bold text-ink">
              Interests / Sectors
            </span>
            <input
              value={profile.interests}
              onChange={(event) => updateProfile('interests', event.target.value)}
              placeholder="e.g. fintech, edtech, consumer"
              className={inputClass}
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-2 block font-display text-sm font-bold text-ink">
            What opportunity are you looking for? *
          </span>
          <input
            required
            value={profile.goal}
            onChange={(event) => updateProfile('goal', event.target.value)}
            placeholder="e.g. Software Engineering Intern / Product Role"
            className={inputClass}
          />
        </label>

        <div className="flex justify-center pt-2">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary px-8 py-3.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving profile...
              </>
            ) : (
              <>
                Find my matches
                <ArrowUpRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </main>
  );
}
