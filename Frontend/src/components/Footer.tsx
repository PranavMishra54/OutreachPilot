import { ArrowUpRight } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-ink/8 bg-cream pt-8 pb-8">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-4 pt-6 sm:flex-row">
          <p className="font-mono-display text-xs text-ink/40">
            © 2026 OutreachPilot. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            <span className="font-inter text-xs text-ink/40">
              Made with sharp pencils &amp; sharper minds
            </span>
          </div>
          <a
            href="#top"
            className="flex items-center gap-1.5 font-inter text-xs font-semibold text-ink/60 transition-colors hover:text-ink"
          >
            Back to top
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
