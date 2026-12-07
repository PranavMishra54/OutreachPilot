import { useInView } from '@/hooks/useInView';
import {
  BookOpen,
  Receipt,
  TrendingUp,
  PiggyBank,
  Building2,
  Rocket,
} from 'lucide-react';

const services = [
  {
    icon: BookOpen,
    title: 'Add your background',
    desc: 'Upload your CV or answer a few questions. Review and edit the education, experience, skills and interests we extract.',
    accent: 'bg-lime',
    iconBg: 'bg-ink',
    iconColor: 'text-lime',
  },
  {
    icon: Receipt,
    title: 'Find the right people',
    desc: "Get a ranked list of founders of Indian startups, with the reason each one is relevant to you.",
    accent: 'bg-lilac',
    iconBg: 'bg-ink',
    iconColor: 'text-lilac',
  },
  {
    icon: TrendingUp,
    title: 'Founder profiles',
    desc: 'See each founder’s background and startup, plus what you have in common before you reach out.',
    accent: 'bg-sunny',
    iconBg: 'bg-ink',
    iconColor: 'text-sunny',
  },
  {
    icon: PiggyBank,
    title: 'Review and send',
    desc: 'Get a short email built only from shared facts. Edit it, then send a test to yourself.',
    accent: 'bg-ink',
    iconBg: 'bg-lime',
    iconColor: 'text-ink',
  },
  {
    icon: Building2,
    title: 'Verified emails',
    desc: 'See email status and the checks used to assess a founder address. No founder is emailed to verify it.',
    accent: 'bg-lilac',
    iconBg: 'bg-ink',
    iconColor: 'text-lilac',
  },
  {
    icon: Rocket,
    title: 'Track outreach',
    desc: 'See who you contacted and what happened next, including replies and follow-ups.',
    accent: 'bg-lime',
    iconBg: 'bg-ink',
    iconColor: 'text-lime',
  },
];

function ServiceCard({
  service,
  index,
  inView,
}: {
  service: (typeof services)[number];
  index: number;
  inView: boolean;
}) {
  const Icon = service.icon;

  return (
    <article
      className={`group relative h-full overflow-hidden rounded-3xl border border-ink/8 bg-cream p-7 transition-all duration-300 hover:-translate-y-1 hover:border-ink/20 hover:shadow-xl hover:shadow-ink/5 sm:p-8 ${
        inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
      }`}
      style={{ transitionDelay: `${index * 80}ms` }}
    >
      {/* Accent bar */}
      <div
        className={`absolute left-0 top-0 h-full w-1.5 ${service.accent} transition-all duration-500 group-hover:w-2`}
      />

      <div
        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${service.iconBg}`}
      >
        <Icon className={`h-6 w-6 ${service.iconColor}`} />
      </div>

      <h3 className="mt-5 font-display text-2xl font-bold text-ink">
        {service.title}
      </h3>
      <p className="mt-2.5 font-inter text-sm leading-relaxed text-ink/65">
        {service.desc}
      </p>
    </article>
  );
}

export default function Services() {
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <section id="services" className="scroll-mt-20 bg-ink py-20 sm:py-28" ref={ref}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-14 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <h2 className="font-display text-4xl font-bold tracking-tight text-cream sm:text-5xl">
              Find the right founders,
              <br />
              and write to them like a human.
            </h2>
          </div>
          <p className="max-w-sm font-inter text-base text-cream/50">
            From your CV to a tracked inbox, every step in one place. You stay in control of every email.
          </p>
        </div>

        <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service, i) => (
            <ServiceCard
              key={i}
              service={service}
              index={i}
              inView={inView}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
