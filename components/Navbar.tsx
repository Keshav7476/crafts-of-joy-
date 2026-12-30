import Link from "next/link";
import { Gift, ShieldCheck } from "lucide-react";

export function Navbar({ showAdminLink = true }: { showAdminLink?: boolean }) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-earth-200/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 group">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-terracotta-600 text-white shadow-sm group-hover:bg-terracotta-700 transition">
            <Gift className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block truncate font-display text-sm sm:text-base font-bold tracking-tight text-earth-900 leading-tight">
              Crafts of Joy
            </span>
            <p className="truncate text-[9px] sm:text-[9.5px] font-medium leading-none text-earth-600 mt-0.5">
              Nirmaan Goa · JOGW
            </p>
          </div>
        </Link>

        <nav className="flex shrink-0 items-center">
          {showAdminLink && (
            <Link
              href="/admin"
              aria-label="Admin"
              title="Admin"
              className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-earth-200 bg-white text-earth-700 hover:border-terracotta-300 hover:text-terracotta-700 transition"
            >
              <ShieldCheck className="h-4 w-4" />
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
