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
  Gift,
  ArrowRight,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Input,
  SolidPanel,
  Toggle,
} from "@/components/ui";
import { GiftTagArt } from "@/components/artwork";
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
      <div className="min-h-screen flex items-center justify-center bg-cream text-sm text-wood-700">
        Checking admin session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-cream">
        <Link href="/" className="mb-6 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sakura-600 text-white shadow-soft">
            <Gift className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-display text-3xl text-wood-900">
            Crafts of Joy
          </span>
        </Link>

        <SolidPanel className="w-full max-w-sm p-6 sm:p-8">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sakura-600">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h1 className="font-display text-2xl text-wood-900">
                Admin Login
              </h1>
            </div>
            <GiftTagArt className="h-8 w-8" />
          </div>
          <p className="text-xs text-wood-700 mb-5">
            Restricted to authorized Crafts of Joy team emails only.
          </p>

          {loginError && (
            <div className="mb-4">
              <Alert variant="danger">{loginError}</Alert>
            </div>
          )}

          {isSupabaseClientConfigured ? (
            <Button
              size="lg"
              loading={loggingIn}
              onClick={handleGoogleLogin}
              className="w-full"
            >
              {loggingIn ? "Redirecting to Google..." : "Login with Google"}
              {!loggingIn && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </Button>
          ) : (
            <form onSubmit={handleDemoEmailLogin} className="space-y-4">
              <Input
                label="Authorized Admin Email (Demo Mode)"
                type="email"
                value={demoEmail}
                onChange={(e) => setDemoEmail(e.target.value)}
                placeholder="f20251103@goa.bits-pilani.ac.in"
                required
              />
              <Button
                type="submit"
                size="lg"
                loading={loggingIn}
                className="w-full"
              >
                {loggingIn ? "Verifying..." : "Sign In as Admin"}
              </Button>
            </form>
          )}
        </SolidPanel>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <header className="no-print sticky top-0 z-40 border-b border-wood-200 bg-cream">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sakura-600 text-white">
                <Gift className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="font-display text-xl text-wood-900">
                COJ Admin
              </span>
            </Link>

            <nav className="flex items-center gap-1.5 overflow-x-auto">
              {ADMIN_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = pathname === tab.href;
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sakura-600 ${
                      active
                        ? "bg-sakura-600 text-white"
                        : "text-wood-700 hover:bg-wood-100 border border-transparent hover:border-wood-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {tab.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {adminUser && (
              <Badge variant="lavender" className="hidden md:inline-flex">
                {adminUser}
              </Badge>
            )}
            <Toggle
              checked={salesOpen}
              onChange={handleToggleSales}
              disabled={togglingSales}
              label={`Sales: ${salesOpen ? "OPEN" : "CLOSED"}`}
              icon={<Power className="h-3.5 w-3.5" aria-hidden="true" />}
            />
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
