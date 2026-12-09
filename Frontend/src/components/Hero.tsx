import { ArrowUpRight } from 'lucide-react';

export default function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-cream pt-32 pb-20 sm:pt-40 sm:pb-32 grain"
    >
      {/* Abstract geometric shapes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-10 -right-20 h-72 w-72 rounded-full bg-lime/20 blur-3xl" />
        <div className="absolute top-40 -left-20 h-80 w-80 rounded-full bg-lilac/20 blur-3xl" />

        {/* Floating geometric shapes */}
        <div className="absolute right-[8%] top-[22%] hidden lg:block">
          <div>
            <div className="h-16 w-16 rounded-2xl bg-lime shadow-lg shadow-lime/30" />
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          {/* Left content */}
          <div>

            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl lg:text-7xl">
              Find your way into the right startup..
            </h1>

            <p className="mt-6 max-w-md font-inter text-lg leading-relaxed text-ink/70">
              Tell us about you. We'll find the right founders and draft a personal email for each one..
            </p>

            <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <a href="/signup" className="btn-primary text-base px-8 py-4">
                Get started
                <ArrowUpRight className="h-5 w-5" />
              </a>
              <a href="/how-it-works" className="btn-lime text-base px-8 py-4">
                How it works
              </a>
            </div>
          </div>

          {/* Right abstract dashboard card */}
          <div className="relative min-h-[18rem] sm:min-h-[24rem] lg:min-h-[30rem]">
            <div className="grid h-[18rem] grid-cols-3 grid-rows-[1fr_1.15fr] gap-3 sm:h-[24rem] lg:h-[34rem]">
              <div className="relative overflow-hidden rounded-2xl">
                <img
                  src="https://res.cloudinary.com/dy9ceyirp/image/upload/v1796550812/images_1_zxotej.webp"
                  alt="Small-business founders"
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="relative overflow-hidden rounded-2xl">
                <img
                  src="https://res.cloudinary.com/dy9ceyirp/image/upload/v1796550812/images_wgk9vb.webp"
                  alt="Entrepreneur"
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="relative overflow-hidden rounded-2xl">
                <img
                  src="https://res.cloudinary.com/dy9ceyirp/image/upload/v1796550812/1674100659-pbansal_fkocxi.webp"
                  alt="Peyush Bansal"
                  className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="relative col-span-2 overflow-hidden rounded-2xl">
                <img
                  src="https://res.cloudinary.com/dy9ceyirp/image/upload/v1796550813/alakh-pandey_uzroix.webp"
                  alt="Alakh Pandey"
                  className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="relative overflow-hidden rounded-2xl">
                <img
                  src="https://res.cloudinary.com/dy9ceyirp/image/upload/v1796550812/ey-ghazal-alagh-and-varun-alagh_qcogh0.webp"
                  alt="Ghazal Alagh and Varun Alagh"
                  className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-105"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
