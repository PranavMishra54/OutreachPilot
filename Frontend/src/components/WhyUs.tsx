import { useInView } from '@/hooks/useInView';

export default function WhyUs() {
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <section id="why" className="bg-cream py-20 sm:py-28" ref={ref}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div
          className={`transition-all duration-700 ${
            inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          <div>
            <p className="font-mono-display text-sm font-bold uppercase tracking-wider text-ink/40">
              / why tally
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
              The numbers are
              <br />
              personal.
            </h2>
            <p className="mt-5 max-w-md font-inter text-lg leading-relaxed text-ink/65">
              Your business pays the bills, supports your family, and carries
              your name. We never lose sight of that. Think of us as your
              always-on finance partner: proactive, responsive, and genuinely
              invested in your next chapter.
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}
