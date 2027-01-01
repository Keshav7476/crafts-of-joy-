import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Navbar({
  showAdminLink = true,
  showLogos = true,
}: {
  showAdminLink?: boolean;
  showLogos?: boolean;
}) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-earth-200/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 group">
          {showLogos && (
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-earth-200 bg-white p-0.5 shadow-sm group-hover:border-terracotta-300 transition">
              <img
                src="/logos/jogw-logo.png"
                alt="JOGW — Joy of Giving Week"
                className="h-full w-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0">
            <span className="block truncate font-display text-sm sm:text-base font-bold tracking-tight text-earth-900 leading-tight">
              Crafts of Joy
            </span>
            <p className="truncate text-[9px] sm:text-[9.5px] font-medium leading-none text-earth-600 mt-0.5">
              Nirmaan Goa · JOGW
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
          {showLogos && (
            <img
              src="/logos/nirmaan-logo.png"
              alt="Nirmaan.org"
              className="h-9 sm:h-11 w-auto object-contain"
            />
          )}

          {showAdminLink && (
            <>
              {showLogos && (
                <span
                  className="h-6 sm:h-7 w-px bg-earth-200"
                  aria-hidden="true"
                />
              )}
              <Link
                href="/admin"
                aria-label="Admin"
                title="Admin"
                className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-earth-200 bg-white text-earth-700 hover:border-terracotta-300 hover:text-terracotta-700 transition"
              >
                <ShieldCheck className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
