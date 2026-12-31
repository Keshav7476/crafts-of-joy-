import { Instagram } from "lucide-react";

export function Footer() {
  return (
    <footer className="no-print px-4 pb-8 pt-12 sm:px-6">
      <div className="mx-auto max-w-card border-t hairline-divider pt-8">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row sm:items-center">
          <div className="text-center sm:text-left">
            <p className="font-display text-subheading font-semibold text-ink">
              Crafts of Joy
            </p>
            <p className="mt-1 max-w-md text-small text-ink-2">
              An event under Joy of Giving Week (JOGW) by Nirmaan Goa Chapter,
              BITS Pilani K.K. Birla Goa Campus. Handcrafted by Samruddhi SHG.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <img
              src="/logos/nirmaan-logo.png"
              alt="Nirmaan.org"
              className="h-8 w-auto object-contain"
            />
            <span className="hidden sm:block h-5 w-px bg-ink/15" aria-hidden="true" />
            <img
              src="/logos/jogw-logo.png"
              alt="JOGW, Joy of Giving Week"
              className="h-9 w-auto object-contain"
            />
            <span className="hidden sm:block h-5 w-px bg-ink/15" aria-hidden="true" />
            <img
              src="/logos/samruddhi-logo-inline.png"
              alt="Samruddhi SHG"
              className="h-5 w-auto object-contain"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t hairline-divider pt-4 text-small text-ink-2 sm:flex-row">
          <p className="text-center sm:text-left">
            &copy; 2026 Nirmaan Goa Chapter. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="mr-1">Follow us:</span>
            <a
              href="https://www.instagram.com/nirmaangoa/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-small font-semibold text-ink shadow-panel hover:bg-soft transition"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-ig-start via-ig-mid to-ig-end text-white shrink-0">
                <Instagram className="h-3 w-3" aria-hidden="true" />
              </span>
              <span>@nirmaangoa</span>
            </a>
            <a
              href="https://www.instagram.com/samruddhi.nirmaangoa/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-small font-semibold text-ink shadow-panel hover:bg-soft transition"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-ig-start via-ig-mid to-ig-end text-white shrink-0">
                <Instagram className="h-3 w-3" aria-hidden="true" />
              </span>
              <span>@samruddhi.nirmaangoa</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
