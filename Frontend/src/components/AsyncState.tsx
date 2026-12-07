import { ArrowUpRight, Loader2 } from 'lucide-react';

export function PageHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description: string;
}) {
  return (
    <header className="mb-10 max-w-3xl">
      {eyebrow && (
        <p className="font-mono-display text-sm font-bold uppercase tracking-wider text-ink/40">
          {eyebrow}
        </p>
      )}
      <h1 className={`${eyebrow ? 'mt-3 ' : ''}font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl`}>
        {title}
      </h1>
      <p className="mt-4 font-inter text-lg leading-relaxed text-ink/65">
        {description}
      </p>
    </header>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 py-12 text-ink/60" role="status">
      <Loader2 className="h-5 w-5 animate-spin" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 font-semibold underline"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  href,
  action,
}: {
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <div className="rounded-3xl border border-ink/8 bg-white/50 p-8 text-center">
      <h2 className="font-display text-2xl font-bold text-ink">{title}</h2>
      <p className="mx-auto mt-3 max-w-xl leading-relaxed text-ink/65">
        {description}
      </p>
      <a href={href} className="btn-primary mt-6">
        {action}
        <ArrowUpRight className="h-4 w-4" />
      </a>
    </div>
  );
}