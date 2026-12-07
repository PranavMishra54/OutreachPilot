import { useInView, useCountUp } from '@/hooks/useInView';
import { TrendingUp, Building2, Smile, ShieldCheck } from 'lucide-react';
import { mockStartups } from '@/data/mockStartups';

const sectorCount = new Set(mockStartups.map((startup) => startup.sector)).size;

const stats = [
  {
    icon: TrendingUp,
    value: mockStartups.length,
    suffix: '+',
    label: 'Indian startups in the database',
    color: 'bg-lime',
    textColor: 'text-ink',
  },
  {
    icon: Building2,
    value: sectorCount,
    suffix: '',
    label: 'Sectors covered',
    color: 'bg-lilac',
    textColor: 'text-ink',
  },
  {
    icon: Smile,
    value: 100,
    suffix: '%',
    label: 'Emails reviewed by you before sending',
    color: 'bg-sunny',
    textColor: 'text-ink',
  },
  {
    icon: ShieldCheck,
    value: 3,
    suffix: '',
    label: 'Checks to verify each founder email',
    color: 'bg-ink',
    textColor: 'text-cream',
  },
];

function StatCard({
  stat,
  index,
  start,
}: {
  stat: (typeof stats)[number];
  index: number;
  start: boolean;
}) {
  const Icon = stat.icon;
  const count = useCountUp(stat.value, 2000, start);

  return (
    <div className={`relative rounded-3xl ${stat.color} p-7 transition-all duration-500 ${start ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`} style={{ transitionDelay: `${index * 100}ms` }}>
      <div className="flex items-start justify-between">
        <Icon className={`h-7 w-7 ${stat.textColor} opacity-70`} />
      </div>
      <p className={`mt-6 font-mono-display text-4xl font-bold ${stat.textColor} sm:text-5xl`}>
        {count}{stat.suffix}
      </p>
      <p className={`mt-2 font-inter text-sm ${stat.textColor} opacity-80`}>
        {stat.label}
      </p>
    </div>
  );
}

export default function Stats() {
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <section id="results" className="bg-cream py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-12 max-w-2xl">
          <h2 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Real data, no made-up claims.
          </h2>
        </div>

        <div ref={ref} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <StatCard key={stat.label} stat={stat} index={i} start={inView} />
          ))}
        </div>
      </div>
    </section>
  );
}
