import { ArrowUpRight, Check } from 'lucide-react';

const perks = [
  'Free 30-min discovery call',
  'Custom pricing within 24 hrs',
  'No long-term contracts',
  'Cancel anytime',
];

export default function CTA() {
  return (
    <section className="bg-cream py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-8 py-14 sm:px-16 sm:py-20 grain">
          {/* Decorative shapes */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lime/15 blur-3xl" />
            <div className="absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-lilac/15 blur-3xl" />
            <div className="absolute right-[10%] top-[15%] h-10 w-10 rounded-xl bg-lime/30" />
            <div
              className="absolute left-[15%] bottom-[20%] h-8 w-8 rounded-full border-2 border-sunny/40"
            />
          </div>

          <div className="relative z-10 flex flex-col items-center text-center">
            <h2 className="max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight text-cream sm:text-5xl lg:text-6xl">
              Let's make your
              <br />
              <span className="text-lime">numbers work</span> for you.
            </h2>
            <p className="mt-5 max-w-xl font-inter text-lg text-cream/60">
              Book a free call and we'll show you exactly where you're leaving
              money on the table. No pressure, no jargon, just a plan.
            </p>

            <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row">
              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-full bg-lime px-8 py-4 font-display text-base font-bold text-ink transition-all duration-300 hover:scale-105 hover:brightness-105 active:scale-95"
              >
                Get in touch
                <ArrowUpRight className="h-5 w-5" />
              </a>
              <a
                href="#services"
                className="inline-flex items-center gap-2 rounded-full border-2 border-cream/20 px-8 py-4 font-display text-base font-bold text-cream transition-all duration-300 hover:border-cream/40 hover:bg-cream/5 active:scale-95"
              >
                Explore services
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              {perks.map((perk, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-lime">
                    <Check className="h-3 w-3 text-ink" strokeWidth={3} />
                  </div>
                  <span className="font-inter text-sm text-cream/70">
                    {perk}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
