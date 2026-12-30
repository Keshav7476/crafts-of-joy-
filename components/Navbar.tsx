import Link from "next/link";
import { Gift, ShieldCheck } from "lucide-react";

export function Navbar({ showAdminLink = true }: { showAdminLink?: boolean }) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-wood-200/80 bg-cream/95 supports-[backdrop-filter]:bg-cream/80 supports-[backdrop-filter]:backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sakura-600 text-white shadow-soft group-hover:bg-sakura-700 transition">
            <Gift className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <span className="font-display text-xl tracking-tight text-wood-900">
              Crafts of Joy
            </span>
            <p className="text-[11px] font-medium leading-none text-wood-700">
              BITS Pilani Goa · SHG Initiative
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-3">
          {showAdminLink && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-wood-200 bg-cream px-3.5 py-1.5 text-xs font-medium text-wood-900 hover:bg-wood-100 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sakura-600"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-sakura-600" aria-hidden="true" />
              Admin
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
