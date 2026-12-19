import Link from "next/link";
import { Gift, ShieldCheck } from "lucide-react";

export function Navbar({ showAdminLink = true }: { showAdminLink?: boolean }) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-earth-200/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta-600 text-white shadow-sm group-hover:bg-terracotta-700 transition">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-tight text-earth-900">
              Crafts of Joy
            </span>
            <p className="text-[11px] font-medium leading-none text-earth-600">
              BITS Pilani Goa · SHG Initiative
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-3">
          <Link
            href="/order"
            className="hidden sm:inline-flex text-sm font-medium text-earth-700 hover:text-terracotta-600 transition"
          >
            Place Order
          </Link>
          {showAdminLink && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-earth-200 bg-white px-3 py-1.5 text-xs font-semibold text-earth-700 hover:border-terracotta-300 hover:text-terracotta-700 transition"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
