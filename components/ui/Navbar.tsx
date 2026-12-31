import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export interface NavbarProps {
  showAdminLink?: boolean;
  showLogos?: boolean;
}

export function Navbar({
  showAdminLink = true,
  showLogos = true,
}: NavbarProps) {
  return (
    <header className="no-print w-full px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="mx-auto flex max-w-card items-center justify-between gap-3 rounded-full bg-paper px-4 py-2.5 shadow-panel sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          {showLogos && (
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-soft p-1">
              <img
                src="/logos/jogw-logo.png"
                alt="JOGW, Joy of Giving Week"
                className="h-full w-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0">
            <span className="block truncate font-display text-lg sm:text-xl font-semibold tracking-tight text-ink leading-tight">
              Crafts of Joy
            </span>
            <p className="truncate text-small leading-none text-ink-2">
              Nirmaan Goa · JOGW
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          {showLogos && (
            <img
              src="/logos/nirmaan-logo.png"
              alt="Nirmaan.org"
              className="h-8 sm:h-10 w-auto object-contain"
            />
          )}

          {showAdminLink && (
            <>
              {showLogos && (
                <span
                  className="h-6 w-px bg-ink/15"
                  aria-hidden="true"
                />
              )}
              <Link
                href="/admin"
                aria-label="Admin"
                title="Admin"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-soft text-accent-text hover:bg-blob/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 transition"
              >
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
