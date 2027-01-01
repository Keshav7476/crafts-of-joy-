"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  ClipboardList,
  KeyRound,
  LogOut,
  Mail,
  Power,
  ShieldCheck,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase";
import { JogwLoader, JogwSpinner } from "@/components/JogwLoader";

const ADMIN_TABS = [
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/otp", label: "OTP", icon: KeyRound },
  { href: "/admin/email", label: "Email", icon: Mail },
  { href: "/admin/soj", label: "SoJ", icon: Sparkles },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [salesOpen, setSalesOpen] = useState(true);
  const [togglingSales, setTogglingSales] = useState(false);

  const [demoEmail, setDemoEmail] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    async function verifySupabaseToken(accessToken: string): Promise<boolean> {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken }),
      });
      const data = await res.json();
      if (!active) return false;

      if (res.ok) {
        setAuthenticated(true);
        setAdminUser(data.username || "Admin");
        setLoginError("");
        return true;
      }

      setLoginError(data.error || "Access denied: email is not authorized.");
      const sb = getSupabaseBrowserClient();
      if (sb) await sb.auth.signOut();
      return false;
    }

    async function check() {
      try {
        const [sessionRes, setRes] = await Promise.all([
          fetch("/api/admin/login", { cache: "no-store" }),
          fetch("/api/admin/settings", { cache: "no-store" }),
        ]);
        const session = await sessionRes.json();
        const settings = await setRes.json();
        if (!active) return;
        setSalesOpen(Boolean(settings.salesOpen));

        if (session.authenticated) {
          setAuthenticated(true);
          setAdminUser(session.username || "Admin");
          return;
        }

        // If returning from Google OAuth, verify the Supabase user against the admin allowlist
        if (isSupabaseClientConfigured) {
          const sb = getSupabaseBrowserClient();
          if (sb) {
            const { data: sub } = sb.auth.onAuthStateChange(
              async (_event, nextSession) => {
                if (!active || !nextSession?.access_token) return;
                await verifySupabaseToken(nextSession.access_token);
              }
            );
            unsubscribe = () => sub.subscription.unsubscribe();

            const {
              data: { session: sbSession },
            } = await sb.auth.getSession();
            if (sbSession?.access_token) {
              const ok = await verifySupabaseToken(sbSession.access_token);
              if (ok) return;
            }
          }
        }
        setAuthenticated(false);
      } catch {
        if (active) setAuthenticated(false);
      } finally {
        if (active) setChecked(true);
      }
    }
    check();

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  async function handleGoogleLogin() {
    setLoginError("");
    setLoggingIn(true);
    try {
      const sb = getSupabaseBrowserClient();
      if (!sb) {
        setLoginError("Google OAuth is not configured.");
        setLoggingIn(false);
        return;
      }
      const redirectTo = `${window.location.origin}${pathname || "/admin/inventory"}`;
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        setLoginError(error.message);
        setLoggingIn(false);
      }
    } catch {
      setLoginError("Could not start Google sign-in.");
      setLoggingIn(false);
    }
  }

  async function handleDemoEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Access denied.");
        return;
      }
      setAuthenticated(true);
      setAdminUser(data.username || "Admin");
    } catch {
      setLoginError("Network error while logging in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    if (isSupabaseClientConfigured) {
      const sb = getSupabaseBrowserClient();
      if (sb) await sb.auth.signOut();
    }
    setAuthenticated(false);
    setAdminUser("");
    setDemoEmail("");
  }

  async function handleToggleSales() {
    setTogglingSales(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salesOpen: !salesOpen }),
      });
      if (res.ok) {
        const data = await res.json();
        setSalesOpen(Boolean(data.salesOpen));
      }
    } finally {
      setTogglingSales(false);
    }
  }

  if (!checked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <JogwLoader label="Checking admin session..." />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-cream">
        <Link href="/" className="mb-6 flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-earth-200 bg-white p-0.5 shadow-sm">
            <img
              src="/logos/jogw-logo.png"
              alt="JOGW — Joy of Giving Week"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="font-display text-2xl font-bold text-earth-900">
            Crafts of Joy
          </span>
        </Link>

        <div className="w-full max-w-sm rounded-2xl border border-earth-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2 text-terracotta-700 mb-1">
            <ShieldCheck className="h-5 w-5" />
            <h1 className="font-display text-xl font-bold text-earth-900">
              Admin Login
            </h1>
          </div>
          <p className="text-xs text-earth-600 mb-5">
            Restricted to authorized Crafts of Joy team emails only.
          </p>

          {loginError && (
            <p className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
              {loginError}
            </p>
          )}

          {isSupabaseClientConfigured ? (
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loggingIn}
              className="btn-primary w-full py-3"
            >
              {loggingIn ? (
                <>
                  <JogwSpinner size="xs" />
                  Redirecting to Google...
                </>
              ) : (
                <>
                  Login with Google
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          ) : (
            <form onSubmit={handleDemoEmailLogin} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Authorized Admin Email (Demo Mode)
                </label>
                <input
                  type="email"
                  className="input-field"
                  value={demoEmail}
                  onChange={(e) => setDemoEmail(e.target.value)}
                  placeholder="f20251103@goa.bits-pilani.ac.in"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="btn-primary w-full py-2.5"
              >
                {loggingIn ? (
                  <>
                    <JogwSpinner size="xs" />
                    Verifying...
                  </>
                ) : (
                  "Sign In as Admin"
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-cream">
      <header className="no-print sticky top-0 z-40 border-b border-earth-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 py-2.5 sm:px-6 sm:py-3">
          {/* Top bar: Brand + Desktop Nav + Controls */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3 md:gap-5">
              <Link href="/" className="flex shrink-0 items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-earth-200 bg-white p-0.5 shadow-sm">
                  <img
                    src="/logos/jogw-logo.png"
                    alt="JOGW — Joy of Giving Week"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="font-display text-base sm:text-lg font-bold text-earth-900 whitespace-nowrap">
                  COJ Admin
                </span>
              </Link>

              {/* Desktop inline tabs */}
              <nav className="hidden md:flex items-center gap-1">
                {ADMIN_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = pathname === tab.href;
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                        active
                          ? "bg-terracotta-600 text-white"
                          : "text-earth-700 hover:bg-earth-100"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {adminUser && (
                <span className="hidden lg:inline-flex rounded-lg bg-cream border border-earth-200 px-2.5 py-1 text-[11px] font-semibold text-earth-800 whitespace-nowrap">
                  {adminUser}
                </span>
              )}
              <button
                type="button"
                onClick={handleToggleSales}
                disabled={togglingSales}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold border transition whitespace-nowrap ${
                  salesOpen
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    : "border-red-300 bg-red-50 text-red-800 hover:bg-red-100"
                }`}
                title="Toggle stall ordering hours"
              >
                <Power className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                <span className="hidden sm:inline">Sales:</span>{" "}
                {salesOpen ? "OPEN" : "CLOSED"}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-full border border-earth-200 bg-white px-3 py-1.5 text-xs font-semibold text-earth-700 hover:bg-earth-100 whitespace-nowrap"
                aria-label="Logout"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>

          {/* Mobile 5-column equal tab bar (no sideways clipping) */}
          <nav className="mt-2.5 grid grid-cols-5 gap-1 md:hidden">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-[11px] font-semibold transition ${
                    active
                      ? "bg-terracotta-600 text-white shadow-sm"
                      : "bg-cream/80 text-earth-700 border border-earth-200/70"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate max-w-full">{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-6 sm:py-8 min-w-0">
        {children}
      </main>
    </div>
  );
}
