import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  Globe,
  MapPin,
  Search,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState, PageHeading } from '@/components/AsyncState';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchFounders,
  fetchOutreachRecords,
  fetchProfile,
  getFounderDomainHref,
  getFounderInitials,
  type Founder,
  type OutreachRecord,
  type UserProfile,
} from '@/lib/api';
import { computeFounderRelevance } from '@/lib/matching';

export default function MatchesPage() {
  const { user, loading: authLoading } = useAuth();
  const [founders, setFounders] = useState<Founder[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [outreachByFounderId, setOutreachByFounderId] = useState<Record<string, OutreachRecord>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('All');

  const loadFounders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [founderList, userProfile, outreachList] = await Promise.all([
        fetchFounders(),
        fetchProfile().catch(() => null),
        fetchOutreachRecords().catch(() => []),
      ]);
      setFounders(founderList);
      setProfile(userProfile);
      const map: Record<string, OutreachRecord> = {};
      for (const item of outreachList) {
        map[item.founderId] = item;
      }
      setOutreachByFounderId(map);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load founders from Supabase.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadFounders();
  }, [authLoading, user, loadFounders]);

  const sectors = useMemo(() => {
    const unique = Array.from(new Set(founders.map((f) => f.sector).filter(Boolean))).sort();
    return ['All', ...unique];
  }, [founders]);

  const rankedFounders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return founders
      .map((founder) => ({
        founder,
        relevance: computeFounderRelevance(founder, profile),
      }))
      .filter(({ founder }) => {
        if (selectedSector !== 'All' && founder.sector !== selectedSector) {
          return false;
        }
        if (!query) return true;
        const haystack = [
          founder.name,
          founder.role,
          founder.company,
          founder.country,
          founder.sector,
          founder.domain,
          founder.education,
          founder.experience,
          founder.description,
          founder.skills.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      })
      .sort((a, b) => b.relevance.scorePts - a.relevance.scorePts);
  }, [founders, profile, searchQuery, selectedSector]);

  const outreachValues = Object.values(outreachByFounderId);
  const sentCount = outreachValues.filter(
    (item) => item.status === 'Test sent' || item.status === 'Replied'
  ).length;
  const repliedCount = outreachValues.filter((item) => item.status === 'Replied').length;

  return (
    <main className="relative overflow-hidden bg-cream pb-20 pt-32 sm:pb-28 sm:pt-40 grain">
      {/* Subtle Hero-style background accents */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-10 -right-20 h-72 w-72 rounded-full bg-lime/20 blur-3xl" />
        <div className="absolute top-40 -left-20 h-80 w-80 rounded-full bg-lilac/20 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <PageHeading
          title="People worth meeting."
          description="Explore Indian startup founders from your Supabase database, ranked by shared skills, sector interests, and education."
        />

        {authLoading ? (
          <LoadingState label="Checking your session…" />
        ) : !user ? (
          <EmptyState
            title="Sign in to view your founder matches."
            description="Sign in with Google to load founders from your database and see how your background overlaps."
            href="/login"
            action="Sign in"
          />
        ) : loading ? (
          <LoadingState label="Loading founders from Supabase…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadFounders()} />
        ) : founders.length === 0 ? (
          <EmptyState
            title="No founders found in your database."
            description="Add rows to your Supabase founders table to see them listed here."
            href="/start"
            action="Complete your profile"
          />
        ) : (
          <>
            {/* Overview strip + Search & Sector Pills */}
            <div className="mb-8 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-ink/8 bg-white/50 px-4 py-3.5">
                  <p className="font-mono-display text-[11px] font-bold uppercase tracking-wider text-ink/45">
                    Founders
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">{founders.length}</p>
                </div>
                <div className="rounded-2xl border border-ink/8 bg-white/50 px-4 py-3.5">
                  <p className="font-mono-display text-[11px] font-bold uppercase tracking-wider text-ink/45">
                    Sent
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">{sentCount}</p>
                </div>
                <div className="rounded-2xl border border-ink/8 bg-white/50 px-4 py-3.5">
                  <p className="font-mono-display text-[11px] font-bold uppercase tracking-wider text-ink/45">
                    Replied
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-ink">{repliedCount}</p>
                </div>
                <a
                  href="/outreach"
                  className="flex flex-col justify-between rounded-2xl border border-ink/8 bg-lime/35 px-4 py-3.5 transition-colors hover:bg-lime/55"
                >
                  <p className="font-mono-display text-[11px] font-bold uppercase tracking-wider text-ink/60">
                    Outreach Tracker
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1 font-display text-sm font-bold text-ink">
                    Open tracker <ArrowUpRight className="h-4 w-4" />
                  </span>
                </a>
              </div>

              <div className="flex flex-col gap-4 rounded-3xl border border-ink/8 bg-white/50 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="relative flex-1">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Search by founder, company, sector, skill, or education…"
                      className="w-full rounded-full border border-ink/10 bg-cream py-2.5 pl-11 pr-4 text-sm text-ink placeholder:text-ink/40 focus:border-ink focus:outline-none"
                    />
                  </label>
                  <p className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/50">
                    Showing {rankedFounders.length} of {founders.length} founders
                  </p>
                </div>

                {sectors.length > 2 && (
                  <div className="flex flex-wrap gap-2">
                    {sectors.map((sector) => {
                      const active = selectedSector === sector;
                      return (
                        <button
                          key={sector}
                          type="button"
                          onClick={() => setSelectedSector(sector)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-ink text-cream'
                              : 'border border-ink/10 bg-cream text-ink/70 hover:border-ink/25 hover:text-ink'
                          }`}
                        >
                          {sector}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {rankedFounders.length === 0 ? (
              <div className="rounded-3xl border border-ink/8 bg-white/50 p-8 text-center">
                <h2 className="font-display text-xl font-bold text-ink">No matching founders</h2>
                <p className="mt-2 text-sm text-ink/65">
                  Try clearing your search or selecting a different sector.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedSector('All');
                  }}
                  className="btn-outline mt-5"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {rankedFounders.map(({ founder, relevance }) => {
                  const outreach = outreachByFounderId[founder.id];
                  const statusLabel =
                    outreach?.status === 'Replied'
                      ? 'Replied'
                      : outreach?.status === 'Test sent'
                        ? 'Sent'
                        : null;

                  return (
                    <article
                      key={founder.id}
                      className="flex flex-col justify-between rounded-3xl border border-ink/8 bg-white/50 p-6 transition-all duration-300 hover:border-ink/20 hover:shadow-xl hover:shadow-ink/5 sm:p-8"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3.5">
                            {founder.photo ? (
                              <img
                                src={founder.photo}
                                alt={founder.name}
                                className="h-12 w-12 rounded-2xl object-cover ring-1 ring-ink/10"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink font-display text-sm font-bold text-lime">
                                {getFounderInitials(founder.name)}
                              </div>
                            )}
                            <div>
                              <p className="font-mono-display text-xs font-bold uppercase tracking-wider text-ink/45">
                                {founder.role}
                              </p>
                              <h2 className="mt-0.5 font-display text-2xl font-bold text-ink">
                                {founder.name}
                              </h2>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                            <span className="rounded-full bg-ink px-2.5 py-1 font-mono-display text-xs font-bold text-lime">
                              {relevance.scorePts} pts
                            </span>
                            <span className="rounded-full bg-lilac/40 px-3 py-1 text-xs font-semibold text-ink">
                              {founder.sector}
                            </span>
                            {statusLabel && (
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  statusLabel === 'Replied'
                                    ? 'bg-lime/70 text-ink'
                                    : 'bg-sunny/60 text-ink'
                                }`}
                              >
                                {statusLabel}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink/70">
                          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                            <Building2 className="h-4 w-4 text-ink/45" />
                            {founder.company}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 text-ink/45" />
                            {founder.country}
                          </span>
                          {founder.domain && (
                            <a
                              href={getFounderDomainHref(founder.domain)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-ink/75 underline decoration-ink/25 underline-offset-2 hover:text-ink"
                            >
                              <Globe className="h-4 w-4 text-ink/45" />
                              {founder.domain}
                            </a>
                          )}
                        </div>

                        {relevance.reasons.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {relevance.reasons.map((reason) => (
                              <span
                                key={reason}
                                className="inline-flex items-center gap-1.5 rounded-full bg-lime/50 px-3 py-1 text-xs font-semibold text-ink"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                {reason}
                              </span>
                            ))}
                          </div>
                        )}

                        {founder.description && (
                          <p className="mt-4 leading-relaxed text-ink/75">{founder.description}</p>
                        )}

                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ink/8 pt-4">
                        {founder.checkedAt && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-ink/50">
                            <Calendar className="h-3.5 w-3.5" />
                            Checked {founder.checkedAt}
                          </span>
                        )}
                        <a
                          href={`/people/${encodeURIComponent(founder.id)}`}
                          className="btn-primary px-4 py-2.5 text-xs"
                        >
                          View profile &amp; draft <ArrowUpRight className="h-4 w-4" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

    </main>
  );
}
