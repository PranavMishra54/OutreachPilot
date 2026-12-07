const logos = [
  'Lenskart',
  'Physics Wallah',
  'Mamaearth',
  'Razorpay',
  'Meesho',
  'CRED',
  'Zepto',
  'Ola',
  'Swiggy',
  'Zomato',
  'Nykaa',
  'boAt',
  'Groww',
  'Urban Company',
  'Freshworks',
  'Postman',
  'Unacademy',
  'Moglix',
  'OfBusiness',
  'Mobikwik',
];

export default function Marquee() {
  return (
    <div className="border-y border-ink/8 bg-cream py-6 overflow-hidden">
      <p className="mb-3 px-5 text-center font-mono-display text-[0.65rem] font-bold uppercase tracking-[0.22em] text-ink/55 sm:px-8">
        Startups building the future
      </p>
      <div className="relative flex overflow-hidden">
        <div className="flex shrink-0 animate-marquee items-center gap-12 pr-12">
          {logos.map((logo, i) => (
            <span
              key={i}
              className="font-display text-xl font-bold text-ink/30 whitespace-nowrap transition-colors hover:text-ink/60"
            >
              {logo}
            </span>
          ))}
        </div>
        <div
          className="flex shrink-0 animate-marquee items-center gap-12 pr-12"
          aria-hidden
        >
          {logos.map((logo, i) => (
            <span
              key={i}
              className="font-display text-xl font-bold text-ink/30 whitespace-nowrap transition-colors hover:text-ink/60"
            >
              {logo}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
