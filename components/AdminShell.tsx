"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Boxes,
  ClipboardList,
  Gift,
  KeyRound,
  LogOut,
  Mail,
  Power,
  ShieldCheck,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Footer,
  Input,
  PageBackground,
  Toggle,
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

      setLoginError(data.error || "Access denied. Email is not authorized.");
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
      setLoginError("Could not start Google sign-in. Please try again.");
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
      setLoginError("Network error while signing in. Please try again.");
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
        <div className="flex flex-1 items-center justify-center p-6 text-body text-ink-2">
          Checking admin session...
        </div>
      </PageBackground>
    );
  }

  if (!authenticated) {
    return (
      <PageBackground theme="teal">
        <main className="mx-auto flex w-full max-w-card flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
          <Link
            href="/"
            className="mb-6 inline-flex min-h-[48px] items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-accent-text shadow-panel">
              <Gift className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            </span>
            <span className="font-display text-heading font-semibold text-ink">
              Crafts of Joy
            </span>
          </Link>

          <Card className="max-w-md p-6 sm:p-8">
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-ink/[0.16] pb-4">
                <ShieldCheck
                  className="h-5 w-5 shrink-0 stroke-[1.75] text-accent-text"
                  aria-hidden="true"
                />
                <h1 className="font-display text-subheading font-semibold text-ink">
                  Admin sign in
                </h1>
              </div>
              <p className="text-body text-ink-2">
                Restricted to authorized Crafts of Joy team emails only.
              </p>

              {loginError && <Alert variant="danger">{loginError}</Alert>}

              {isSupabaseClientConfigured ? (
                <Button
                  loading={loggingIn}
                  onClick={handleGoogleLogin}
                  className="w-full"
                >
                  {loggingIn ? "Redirecting" : "Sign in with Google"}
                  {!loggingIn && (
                    <ArrowRight
                      className="h-5 w-5 stroke-[1.75]"
                      aria-hidden="true"
                    />
                  )}
                </Button>
              ) : (
                <form onSubmit={handleDemoEmailLogin} className="space-y-4">
                  <Input
                    label="Authorized admin email"
                    type="email"
                    value={demoEmail}
                    onChange={(e) => setDemoEmail(e.target.value)}
                    placeholder="f20251103@goa.bits-pilani.ac.in"
                    required
                  />
                  <Button type="submit" loading={loggingIn} className="w-full">
                    {loggingIn ? "Signing in" : "Sign in"}
                  </Button>
                </form>
              )}
            </div>
          </Card>
        </main>
        <Footer />
      </PageBackground>
    );
  }

  return (
    <PageBackground theme="teal">
      <header className="no-print w-full bg-paper shadow-panel">
        <div className="mx-auto max-w-card px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-accent-text">
                  <Gift className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                </span>
                <span className="font-display text-subheading font-semibold text-ink">
                  COJ Admin
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-2">
                {ADMIN_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = pathname === tab.href;
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-small font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text ${
                        active
                          ? "bg-accent text-white shadow-accent"
                          : "text-ink-2 hover:bg-soft hover:text-ink"
                      }`}
                    >
                      <Icon className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                      {tab.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {adminUser && (
                <Badge variant="soft" className="hidden lg:inline-flex">
                  {adminUser}
                </Badge>
              )}
              <Toggle
                checked={salesOpen}
                onChange={handleToggleSales}
                disabled={togglingSales}
                label={`Sales: ${salesOpen ? "Open" : "Closed"}`}
                icon={<Power className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />}
              />
              <Button variant="secondary" onClick={handleLogout}>
                <LogOut className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          </div>

          <nav className="mt-3 grid grid-cols-4 gap-2 border-t border-ink/[0.16] pt-3 md:hidden">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-small font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text ${
                    active
                      ? "bg-accent text-white"
                      : "bg-soft/70 text-ink hover:bg-soft"
                  }`}
                >
                  <Icon className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  <span className="truncate max-w-full">{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-card flex-1 px-4 py-6 sm:px-6 sm:py-8 min-w-0">
        {children}
      </main>

      <Footer />
    </PageBackground>
  );
}
