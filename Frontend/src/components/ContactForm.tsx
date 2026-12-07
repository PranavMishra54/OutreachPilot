import { useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Check,
  Mail,
  Phone,
  MapPin,
  Loader2,
} from 'lucide-react';

type FormData = {
  name: string;
  email: string;
  company: string;
  startupStage: string;
  message: string;
};

type FormStatus = 'idle' | 'submitting' | 'success';

const startupStages = [
  'Pre-seed',
  'Seed',
  'Series A',
  'Series B+',
  'Any stage',
];

export default function ContactForm() {
  const [data, setData] = useState<FormData>({
    name: '',
    email: '',
    company: '',
    startupStage: '',
    message: '',
  });
  const [status, setStatus] = useState<FormStatus>('idle');
  const [errors, setErrors] = useState<Partial<FormData>>({});

  const validate = (): boolean => {
    const e: Partial<FormData> = {};
    if (!data.name.trim()) e.name = 'Please enter your name';
    if (!data.email.trim()) e.email = 'Please enter your email';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
      e.email = 'Please enter a valid email address';
    if (!data.message.trim()) e.message = 'Tell us a little about yourself';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setStatus('submitting');
    // Simulate async submission with in-memory state
    setTimeout(() => {
      setStatus('success');
    }, 1400);
  };

  const handleChange = (
    field: keyof FormData,
    value: string
  ) => {
    setData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const resetForm = () => {
    setData({
      name: '',
      email: '',
      company: '',
      startupStage: '',
      message: '',
    });
    setStatus('idle');
  };

  return (
    <section id="contact" className="bg-cream py-10 sm:py-18">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          {/* Left info */}
          <div>
            <p className="font-mono-display text-sm font-bold uppercase tracking-wider text-ink/60">
              / find your fit
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
              Let's find your
              <br />
              next startup.
            </h2>
            <p className="mt-5 max-w-md font-inter text-lg leading-relaxed text-ink/70">
              Tell us about yourself. We'll find the right founders and draft a
              personal email for each one.
            </p>

            <div className="mt-10 space-y-4">
              <div className="flex items-center gap-4 group">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink/5 border border-ink/10 transition-colors group-hover:bg-lime group-hover:border-lime">
                  <Mail className="h-5 w-5 text-ink transition-colors group-hover:text-ink" />
                </div>
                <div>
                  <p className="font-inter text-xs text-ink/50">Founder matches</p>
                  <p className="font-display text-base font-semibold text-ink">
                    Picked for your goals
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 group">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink/5 border border-ink/10 transition-colors group-hover:bg-lilac group-hover:border-lilac">
                  <Phone className="h-5 w-5 text-ink transition-colors group-hover:text-ink" />
                </div>
                <div>
                  <p className="font-inter text-xs text-ink/50">Personalized outreach</p>
                  <p className="font-display text-base font-semibold text-ink">
                    A draft for each founder
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink/5 border border-ink/10">
                  <MapPin className="h-5 w-5 text-ink" />
                </div>
                <div>
                  <p className="font-inter text-xs text-ink/50">You're in control</p>
                  <p className="font-display text-base font-semibold text-ink">
                    Review every email before sending
                  </p>
                </div>
              </div>
            </div>

            {/* Decorative */}
            <div className="mt-10 flex gap-3">
              <div className="rounded-2xl bg-lime/10 px-5 py-3">
                <p className="font-mono-display text-xs font-bold text-ink">
                  Founder matches
                </p>
                <p className="font-mono-display text-xl font-bold text-ink">
                  Just for you
                </p>
              </div>
              <div className="rounded-2xl bg-lilac/15 px-5 py-3">
                <p className="font-mono-display text-xs font-bold text-ink">
                  Email review
                </p>
                <p className="font-mono-display text-xl font-bold text-ink">
                  You approve
                </p>
              </div>
            </div>
          </div>

          {/* Right form */}
          <div className="rounded-3xl bg-black p-7 sm:p-10">
            {status === 'success' ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-lime">
                  <Check className="h-10 w-10 text-ink" strokeWidth={3} />
                </div>
                <h3 className="mt-6 font-display text-3xl font-bold text-cream">
                  Profile received!
                </h3>
                <p className="mt-3 max-w-sm font-inter text-base text-cream/70">
                  Thanks, {data.name || 'there'}! We'll use your profile to
                  find relevant founders and prepare outreach drafts for you
                  to review.
                </p>
                <button
                  onClick={resetForm}
                  className="mt-8 inline-flex items-center gap-2 rounded-full border-2 border-ink/15 px-6 py-3 font-display text-sm font-bold text-cream transition-all hover:border-ink hover:bg-ink hover:text-cream"
                >
                  Start another profile
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block font-display text-sm font-bold text-cream">
                      Name
                    </label>
                    <input
                      type="text"
                      value={data.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      placeholder="Jane Doe"
                      className={`w-full rounded-xl border-2 bg-cream px-4 py-3 font-inter text-sm text-ink placeholder:text-ink transition-colors focus:outline-none ${
                        errors.name
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-ink/10 focus:border-ink'
                      }`}
                    />
                    {errors.name && (
                      <p className="mt-1.5 font-inter text-xs text-red-500">
                        {errors.name}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="mb-2 block font-display text-sm font-bold text-cream">
                      Email
                    </label>
                    <input
                      type="email"
                      value={data.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="jane@company.com"
                      className={`w-full rounded-xl border-2 bg-cream px-4 py-3 font-inter text-sm text-ink placeholder:text-ink transition-colors focus:outline-none ${
                        errors.email
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-ink/10 focus:border-ink'
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1.5 font-inter text-xs text-red-500">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block font-display text-sm font-bold text-cream">
                    Current company or school{' '}
                    <span className="text-cream/50 font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={data.company}
                    onChange={(e) => handleChange('company', e.target.value)}
                    placeholder="Your current company or school"
                    className="w-full rounded-xl border-2 border-ink/10 bg-cream px-4 py-3 font-inter text-sm text-ink placeholder:text-ink transition-colors focus:border-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-display text-sm font-bold text-cream">
                    Preferred startup stage
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {startupStages.map((stage) => (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => handleChange('startupStage', stage)}
                        className={`rounded-full border-2 px-4 py-2 font-inter text-xs font-semibold transition-all ${
                          data.startupStage === stage
                            ? 'border-ink bg-ink text-cream'
                            : 'border-ink/10 text-cream/70 hover:border-ink/30'
                        }`}
                      >
                        {stage}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block font-display text-sm font-bold text-cream">
                    What are you looking for in a startup?
                  </label>
                  <textarea
                    value={data.message}
                    onChange={(e) => handleChange('message', e.target.value)}
                    placeholder="Share your experience, interests, and the founders you'd like to reach..."
                    rows={4}
                    className={`w-full resize-none rounded-xl border-2 bg-cream px-4 py-3 font-inter text-sm text-ink placeholder:text-ink transition-colors focus:outline-none ${
                      errors.message
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-ink/10 focus:border-ink'
                    }`}
                  />
                  {errors.message && (
                    <p className="mt-1.5 font-inter text-xs text-red-500">
                      {errors.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-4 font-display text-base font-bold text-cream transition-all duration-300 hover:scale-[1.02] hover:bg-ink/90 active:scale-95 disabled:opacity-60 disabled:hover:scale-100"
                >
                  {status === 'submitting' ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Finding matches...
                    </>
                  ) : (
                    <>
                      Find my matches
                      <ArrowUpRight className="h-5 w-5" />
                    </>
                  )}
                </button>

                <p className="text-center font-inter text-xs text-cream/60">
                  We'll use your details to prepare your matches and outreach drafts.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
