"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Gift,
  HeartHandshake,
  MapPin,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ALLOWED_DOMAIN, EVENT_SCHEDULE, MESSES } from "@/lib/constants";
import { getSupabaseBrowserClient, isSupabaseClientConfigured } from "@/lib/supabase";
import { isValidBitsEmail } from "@/lib/id-validator";

const ARTISAN_HIGHLIGHTS = [
  {
    name: "Sattari Mahila SHG",
    craft: "Hand-Painted Terracotta Diyas",
    story: "14 women artisans shaping, kiln-firing, and hand-painting festive clay pieces.",
  },
  {
    name: "Canacona Bamboo Collective",
    craft: "Woven Bamboo Gift Baskets",
    story: "Locally harvested bamboo crafted into durable, plastic-free hampers.",
  },
  {
    name: "Mapusa Craft Circle",
    craft: "Embroidered Cotton Totes",
    story: "Traditional hand-embroidery motifs stitched onto natural unbleached cotton.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [demoName, setDemoName] = useState("");
  const [demoEmail, setDemoEmail] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLoginClick() {
    if (isSupabaseClientConfigured) {
      setLoading(true);
      const sb = getSupabaseBrowserClient();
      if (sb) {
        const redirectTo = `${window.location.origin}/order`;
        const { error } = await sb.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo,
            queryParams: {
              hd: "goa.bits-pilani.ac.in",
            },
          },
        });
        if (error) {
          setLoginError(error.message);
          setShowLoginModal(true);
        }
      }
      setLoading(false);
      return;
    }

    // Demo Mode login modal restricted to @goa.bits-pilani.ac.in
    setLoginError("");
    setShowLoginModal(true);
  }

  function handleDemoLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    const cleanEmail = demoEmail.trim().toLowerCase();
    if (!demoName.trim()) {
      setLoginError("Please enter your full name.");
      return;
    }
    if (!isValidBitsEmail(cleanEmail)) {
      setLoginError(`Only ${ALLOWED_DOMAIN} email addresses are allowed.`);
      return;
    }
    sessionStorage.setItem(
      "coj_buyer_session",
      JSON.stringify({ name: demoName.trim(), email: cleanEmail })
    );
    setShowLoginModal(false);
    router.push("/order");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-earth-200/70">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,_rgba(212,90,47,0.12),_transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(245,158,11,0.10),_transparent_45%)]" />
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-terracotta-200 bg-terracotta-50 px-3.5 py-1 text-xs font-semibold text-terracotta-700 mb-6">
                  <Sparkles className="h-3.5 w-3.5" />
                  8-Day Campus Gifting Festival
                </div>
                <h1 className="font-display text-4xl font-bold tracking-tight text-earth-900 sm:text-5xl lg:text-6xl leading-[1.1]">
                  Send a handmade{" "}
                  <span className="text-terracotta-600">Craft of Joy</span>{" "}
                  anonymously.
                </h1>
                <p className="mt-6 max-w-xl text-base text-earth-700 sm:text-lg leading-relaxed">
                  Every gift is handcrafted by local Self-Help Group (SHG) women
                  across Goa. Surprise a friend with an anonymous gift, or treat
                  yourself at our A, C, and D Mess stalls.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handleLoginClick}
                    disabled={loading}
                    className="btn-primary px-6 py-3.5 text-base"
                  >
                    {loading ? "Redirecting..." : `Login with BITS Google`}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className="text-xs text-earth-600 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Restricted to{" "}
                    <code className="rounded bg-earth-100 px-1.5 py-0.5 font-mono text-earth-800">
                      {ALLOWED_DOMAIN}
                    </code>
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-3 gap-4 border-t border-earth-200/80 pt-6 max-w-lg">
                  <div>
                    <p className="font-display text-2xl font-bold text-earth-900">
                      8 Days
                    </p>
                    <p className="text-xs text-earth-600">Sales & distribution</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-earth-900">
                      3 Stalls
                    </p>
                    <p className="text-xs text-earth-600">A, C & D Mess</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-earth-900">
                      100%
                    </p>
                    <p className="text-xs text-earth-600">SHG women made</p>
                  </div>
                </div>
              </div>

              {/* Making-Of Video Showcase */}
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-3xl border border-earth-200 bg-white p-3 shadow-lg">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-terracotta-800 via-terracotta-700 to-earth-900 flex flex-col items-center justify-center p-6 text-center text-white">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm border border-white/30">
                      <Play className="h-7 w-7 fill-white text-white ml-1" />
                    </div>
                    <p className="font-display text-xl font-bold">
                      Behind the Crafts
                    </p>
                    <p className="mt-2 max-w-xs text-xs text-terracotta-100 leading-relaxed">
                      Watch how our SHG women artisans shape, paint, weave, and
                      pack every Crafts of Joy gift by hand.
                    </p>
                    <span className="mt-4 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-white/90">
                      Replace with YouTube / MP4 video embed
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-2 pt-3 pb-1 text-xs text-earth-600">
                    <span className="flex items-center gap-1.5 font-medium text-earth-800">
                      <HeartHandshake className="h-4 w-4 text-terracotta-600" />
                      Supporting 6 Goan Women Collectives
                    </span>
                    <span>2026 Edition</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SHG Artisans Section */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-earth-900">
              Meet the SHG Women Behind Every Gift
            </h2>
            <p className="mt-2 text-sm text-earth-600 sm:text-base">
              No online payment is collected — your order record goes directly to
              the organisation for campus account deduction, supporting women-led
              livelihoods.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {ARTISAN_HIGHLIGHTS.map((item) => (
              <div
                key={item.name}
                className="rounded-2xl border border-earth-200 bg-white p-6 shadow-sm hover:border-terracotta-300 transition"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-saffron-100 text-terracotta-700">
                  <Gift className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-earth-900">
                  {item.name}
                </h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-terracotta-600 mt-1">
                  {item.craft}
                </p>
                <p className="mt-3 text-sm text-earth-700 leading-relaxed">
                  {item.story}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Schedule & Stalls */}
        <section className="border-t border-earth-200/70 bg-earth-100/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="grid gap-8 md:grid-cols-2">
              <div className="rounded-2xl border border-earth-200 bg-white p-6">
                <div className="flex items-center gap-2 text-terracotta-700 font-semibold text-sm mb-4">
                  <CalendarDays className="h-4 w-4" />
                  8-Day Schedule
                </div>
                <div className="space-y-4">
                  {EVENT_SCHEDULE.map((row) => (
                    <div
                      key={row.days}
                      className="rounded-xl bg-cream p-4 border border-earth-200/70"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-earth-900 text-sm">
                          {row.label}
                        </span>
                        <span className="rounded-full bg-terracotta-100 px-2.5 py-0.5 text-xs font-semibold text-terracotta-800">
                          {row.days}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-earth-600 leading-relaxed">
                        {row.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-earth-200 bg-white p-6">
                <div className="flex items-center gap-2 text-terracotta-700 font-semibold text-sm mb-4">
                  <MapPin className="h-4 w-4" />
                  How Stall-Only Buying Works
                </div>
                <ol className="space-y-3 text-sm text-earth-700">
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-terracotta-600 text-xs font-bold text-white">
                      1
                    </span>
                    <span>
                      Visit any stall ({MESSES.join(", ")}) in person on a sales
                      day.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-terracotta-600 text-xs font-bold text-white">
                      2
                    </span>
                    <span>
                      Log in with your <strong>{ALLOWED_DOMAIN}</strong> account,
                      pick handmade gifts, and enter recipient details (or tick{" "}
                      <em>Gift to myself</em>).
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-terracotta-600 text-xs font-bold text-white">
                      3
                    </span>
                    <span>
                      Enter the <strong>one-time OTP</strong> given by the stall
                      admin (valid for 10 minutes) to confirm your order.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-terracotta-600 text-xs font-bold text-white">
                      4
                    </span>
                    <span>
                      Print your receipt! Your recipient receives an anonymous
                      email telling them which stall to collect from tomorrow.
                    </span>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-earth-200 bg-white py-6 text-center text-xs text-earth-600">
        Crafts of Joy · Handmade by SHG Women · BITS Pilani K.K. Birla Goa Campus
      </footer>

      {/* Demo / Fallback Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-earth-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-earth-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-earth-900">
                  BITS Goa Student Login
                </h3>
                <p className="mt-1 text-xs text-earth-600">
                  Demo Mode active (Supabase OAuth keys not set). Enter your{" "}
                  <span className="font-mono">{ALLOWED_DOMAIN}</span> email to
                  continue.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="rounded-lg p-1 text-earth-600 hover:bg-earth-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleDemoLoginSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Full Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Aarav Kulkarni"
                  value={demoName}
                  onChange={(e) => setDemoName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Institutional Email
                </label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="e.g. f20251103@goa.bits-pilani.ac.in"
                  value={demoEmail}
                  onChange={(e) => setDemoEmail(e.target.value)}
                  required
                />
                <p className="mt-1 text-[11px] text-earth-600">
                  Tip: With <code>f20251103@goa.bits-pilani.ac.in</code>, use ID{" "}
                  <code>2025B7PS1103G</code>.
                </p>
              </div>

              {loginError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 border border-red-200">
                  {loginError}
                </p>
              )}

              <button type="submit" className="btn-primary w-full py-3">
                Continue to Order Form
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
