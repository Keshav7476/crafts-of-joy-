"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Boxes,
  ClipboardList,
  KeyRound,
  LogOut,
  Mail,
  Power,
  Sparkles,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  PageBackground,
} from "@/components/ui";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase";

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

      setLoginError(data.error || "Access denied. Use an authorized team email.");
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
        setLoginError("Google sign-in is not configured.");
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
      setLoginError("Could not start Google sign-in. Try again.");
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
        setLoginError(data.error || "Access denied. Check your admin email.");
        return;
      }
      setAuthenticated(true);
      setAdminUser(data.username || "Admin");
    } catch {
      setLoginError("Network error while logging in. Try again.");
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
      <PageBackground theme="teal">
        <div className="flex-1 flex items-center justify-center text-body text-ink-2">
          Checking admin session...
        </div>
      </PageBackground>
    );
  }

  if (!authenticated) {
    return (
      <PageBackground theme="teal" className="items-center justify-center px-4 py-12">
        <Link href="/" className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-paper p-1 shadow-panel">
            <img
              src="/logos/jogw-logo.png"
              alt="JOGW, Joy of Giving Week"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="font-display text-3xl font-semibold text-ink">
            Crafts of Joy
          </span>
        </Link>

        <Card padding="lg" className="max-w-md space-y-5">
          <div>
            <h1 className="font-display text-heading font-semibold text-ink">
              Admin login
            </h1>
            <p className="mt-1 text-small text-ink-2">
              Restricted to authorized Crafts of Joy team emails only.
            </p>
          </div>

          {loginError && <Alert variant="danger">{loginError}</Alert>}

          {isSupabaseClientConfigured ? (
            <Button
              variant="primary"
              size="lg"
              loading={loggingIn}
              onClick={handleGoogleLogin}
              className="w-full"
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {loggingIn ? "Redirecting..." : "Login with Google"}
            </Button>
          ) : (
            <form onSubmit={handleDemoEmailLogin} className="space-y-4">
              <Input
                label="Authorized admin email (Demo Mode)"
                type="email"
                value={demoEmail}
                onChange={(e) => setDemoEmail(e.target.value)}
                placeholder="f20251103@goa.bits-pilani.ac.in"
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loggingIn}
                className="w-full"
              >
                Sign in
              </Button>
            </form>
          )}
        </Card>
      </PageBackground>
    );
  }

  return (
    <PageBackground theme="teal">
      <header className="no-print px-3 pt-4 sm:px-6 sm:pt-5">
        <div className="mx-auto max-w-card rounded-3xl bg-paper px-4 py-3 shadow-panel sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3 md:gap-5">
              <Link href="/" className="flex shrink-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft p-1">
                  <img
                    src="/logos/jogw-logo.png"
                    alt="JOGW, Joy of Giving Week"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="font-display text-xl font-semibold text-ink whitespace-nowrap">
                  COJ Admin
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-1" aria-label="Admin sections">
                {ADMIN_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = pathname === tab.href;
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-small font-bold transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 ${
                        active
                          ? "bg-accent text-white"
                          : "text-ink-2 hover:bg-soft hover:text-ink"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {tab.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {adminUser && (
                <Badge variant="neutral" className="hidden lg:inline-flex">
                  {adminUser}
                </Badge>
              )}
              <button
                type="button"
                onClick={handleToggleSales}
                disabled={togglingSales}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-small font-bold text-white transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 disabled:opacity-50 ${
                  salesOpen ? "bg-success hover:opacity-90" : "bg-danger hover:opacity-90"
                }`}
                title="Toggle stall ordering hours"
              >
                <Power className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Sales:</span>{" "}
                {salesOpen ? "Open" : "Closed"}
              </button>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleLogout}
                aria-label="Logout"
                leftIcon={<LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />}
              >
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          </div>

          <nav className="mt-3 grid grid-cols-5 gap-1 md:hidden" aria-label="Admin sections">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[12px] font-bold transition ${
                    active ? "bg-accent text-white" : "bg-soft text-ink-2"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate max-w-full">{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-card flex-1 px-3 py-6 sm:px-6 sm:py-8 min-w-0">
        {children}
      </main>
    </PageBackground>
  );
}
