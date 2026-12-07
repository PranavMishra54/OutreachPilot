import { useInView } from '@/hooks/useInView';
import { Quote } from 'lucide-react';

const testimonials = [
  {
    quote:
      "Tally caught a $40K duplicate invoice that our previous accountant missed for months. They paid for themselves in week one.",
    author: 'Maya Chen',
    role: 'Owner, Pebble Co.',
    bg: 'bg-lime',
    textColor: 'text-ink',
  },
  {
    quote:
      "I used to dread tax season. Now I literally don't think about it. They handle everything and I just review the summary.",
    author: 'Jordan Reyes',
    role: 'Owner, Driftwood Studio',
    bg: 'bg-ink',
    textColor: 'text-cream',
  },
  {
    quote:
      "The dashboards alone are worth it. I finally understand my burn rate without opening a spreadsheet at 11pm.",
    author: 'Sam Okafor',
    role: 'Owner, Kettle & Co.',
    bg: 'bg-lilac',
    textColor: 'text-ink',
  },
  {
    quote:
      "We went from chaos to audit-ready in three weeks. The team is fast, sharp, and weirdly fun to work with for accountants.",
    author: 'Priya Nair',
    role: 'Owner, Lumen Labs',
    bg: 'bg-sunny',
    textColor: 'text-ink',
  },
];

function TestimonialCard({
  testimonial,
  index,
  inView,
}: {
  testimonial: (typeof testimonials)[number];
  index: number;
  inView: boolean;
}) {
  return (
    <div
      className={`h-full rounded-3xl ${testimonial.bg} p-7 transition-all duration-600 ${
        inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
      }`}
      style={{ transitionDelay: `${index * 120}ms` }}
    >
      <Quote
        className={`h-8 w-8 ${testimonial.textColor} opacity-30`}
        fill="currentColor"
      />
      <p
        className={`mt-4 font-display text-xl font-medium leading-snug ${testimonial.textColor}`}
      >
        "{testimonial.quote}"
      </p>
      <div className="mt-6 flex items-center gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-full ${testimonial.textColor === 'text-cream' ? 'bg-cream/15' : 'bg-ink/10'} font-display text-lg font-bold ${testimonial.textColor}`}
        >
          {testimonial.author.charAt(0)}
        </div>
        <div>
          <p
            className={`font-display text-sm font-bold ${testimonial.textColor}`}
          >
            {testimonial.author}
          </p>
          <p
            className={`font-inter text-xs ${testimonial.textColor} opacity-70`}
          >
            {testimonial.role}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Testimonials() {
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <section
      id="testimonials"
      className="bg-cream py-20 sm:py-28 grain"
      ref={ref}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-14 max-w-2xl">
          <p className="font-mono-display text-sm font-bold uppercase tracking-wider text-ink/40">
            / small business stories
          </p>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Built with owners,
            <br />
            not spreadsheets.
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {testimonials.map((testimonial, i) => (
            <TestimonialCard
              key={i}
              testimonial={testimonial}
              index={i}
              inView={inView}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
