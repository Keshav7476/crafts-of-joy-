"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Gift,
  HeartHandshake,
  Image as ImageIcon,
  Instagram,
  MapPin,
  MessageSquare,
  Mic,
  Music,
  Play,
  QrCode,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { JogwSpinner } from "@/components/JogwLoader";
import { SunflowerBackground } from "@/components/SunflowerBackground";
import { ALLOWED_DOMAIN, MESSES } from "@/lib/constants";
import { getSupabaseBrowserClient, isSupabaseClientConfigured } from "@/lib/supabase";
import { isValidBitsEmail } from "@/lib/id-validator";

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
        // Reuse existing valid BITS session so returning students skip Google sign-in
        const {
          data: { session },
        } = await sb.auth.getSession();
        if (session?.user?.email && isValidBitsEmail(session.user.email)) {
          router.push("/order");
          return;
        }

        const redirectTo = `${window.location.origin}/order`;
        const { error } = await sb.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo,
            queryParams: {
              prompt: "select_account",
              hd: ALLOWED_DOMAIN.replace(/^@/, ""),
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
    <div className="relative isolate min-h-screen flex flex-col bg-cream">
      <SunflowerBackground />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar />

        <main className="relative flex-1 overflow-x-clip">
          {/* Hero Section */}
          <section className="relative">
            <div className="mx-auto max-w-6xl px-4 pb-6 pt-5 sm:px-6 sm:py-10 lg:py-14">
              {/* Mobile above-the-fold layout: Headline + Description + CTA + Video + separate compact stats panel */}
              <div className="space-y-4 lg:hidden">
                <div className="glass-panel rounded-3xl p-4 sm:p-6">
                  <h1 className="font-display text-[1.7rem] sm:text-4xl font-bold tracking-tight text-earth-900 leading-[1.12] text-center">
                    Gift handmade{" "}
                    <span className="text-terracotta-600">Crafts of Joy</span>{" "}
                    anonymously
                  </h1>

                  {/* Description below headline */}
                  <p className="mt-3 text-[13px] text-earth-700 leading-relaxed text-center">
                    Every gift is handcrafted by{" "}
                    <img
                      src="/logos/samruddhi-logo-inline.png"
                      alt="Samruddhi"
                      className="mx-0.5 inline-block h-[1.15em] w-auto align-[-0.14em]"
                    />{" "}
                    Self Help Group (SHG) women from Lamani and Birla. Surprise a
                    friend with an anonymous gift, or treat yourself at our A, C,
                    and D Mess stalls.
                  </p>

                  {/* Sign-in CTA directly above the video */}
                  <div className="mt-4 space-y-1.5">
                    <button
                      type="button"
                      onClick={handleLoginClick}
                      disabled={loading}
                      className="btn-primary w-full rounded-full py-3 font-display text-[16px] tracking-[0.01em] shadow-md"
                    >
                      {loading ? (
                        <JogwSpinner size="xs" />
                      ) : (
                        <Gift className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      )}
                      {loading ? "Redirecting..." : "Send a Craft of Joy"}
                    </button>
                    <p className="text-[11px] text-earth-600 flex items-center justify-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      Sign in with{" "}
                      <code className="rounded bg-earth-100 px-1.5 py-0.5 font-mono text-earth-800">
                        {ALLOWED_DOMAIN}
                      </code>
                    </p>
                  </div>

                  {/* Balanced 16:9 video preview */}
                  <div className="mt-4 overflow-hidden rounded-2xl border border-white/70 bg-white/60 p-2 shadow-sm">
                    <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-gradient-to-br from-terracotta-800 via-terracotta-700 to-earth-900 flex flex-col items-center justify-center px-4 py-3 text-center text-white">
                      <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm border border-white/30">
                        <Play className="h-5 w-5 fill-white text-white ml-0.5" />
                      </div>
                      <p className="font-display text-base font-bold leading-tight">
                        Behind the Crafts
                      </p>
                    </div>
                  </div>
                </div>

                {/* Separate compact mobile stats panel */}
                <div className="glass-panel rounded-2xl px-3 py-3 sm:p-4">
                  <div className="grid grid-cols-3 gap-2 divide-x divide-earth-200/70 text-center">
                    <div>
                      <p className="font-display text-base font-bold text-earth-900 leading-tight">
                        8 Days
                      </p>
                      <p className="mt-0.5 text-[10px] leading-tight text-earth-600">
                        Sales & distribution
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-base font-bold text-earth-900 leading-tight">
                        3 Stalls
                      </p>
                      <p className="mt-0.5 text-[10px] leading-tight text-earth-600">
                        A, C & D Mess
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-base font-bold text-earth-900 leading-tight">
                        100%
                      </p>
                      <p className="mt-0.5 text-[10px] leading-tight text-earth-600">
                        SHG women made
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Desktop two-column layout */}
              <div className="hidden lg:grid lg:grid-cols-12 lg:items-center lg:gap-8">
                {/* Frosted Glass Hero Panel */}
                <div className="glass-panel lg:col-span-7 rounded-3xl p-9">
                  <h1 className="font-display text-[3.4rem] font-bold tracking-tight text-earth-900 leading-[1.08]">
                    Gift handmade{" "}
                    <span className="text-terracotta-600">Crafts of Joy</span>{" "}
                    anonymously
                  </h1>
                  <p className="mt-5 max-w-xl text-lg text-earth-700 leading-relaxed">
                    Every gift is handcrafted by{" "}
                    <img
                      src="/logos/samruddhi-logo-inline.png"
                      alt="Samruddhi"
                      className="mx-0.5 inline-block h-[1.15em] w-auto align-[-0.14em]"
                    />{" "}
                    Self Help Group (SHG) women from Lamani and Birla. Surprise a
                    friend with an anonymous gift, or treat yourself at our A, C,
                    and D Mess stalls.
                  </p>

                  <div className="mt-7 flex flex-col items-start gap-2">
                    <button
                      type="button"
                      onClick={handleLoginClick}
                      disabled={loading}
                      className="btn-primary rounded-full px-7 py-3 font-display text-[17px] tracking-[0.01em]"
                    >
                      {loading ? (
                        <JogwSpinner size="xs" />
                      ) : (
                        <Gift className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      )}
                      {loading ? "Redirecting..." : "Send a Craft of Joy"}
                    </button>
                    <p className="text-xs text-earth-600 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                      Sign in with{" "}
                      <code className="rounded bg-earth-100 px-1.5 py-0.5 font-mono text-earth-800">
                        {ALLOWED_DOMAIN}
                      </code>{" "}
                      to continue
                    </p>
                  </div>

                  {/* Quick Stats */}
                  <div className="mt-7 grid grid-cols-3 gap-4 border-t border-earth-200/80 pt-5 max-w-lg w-full">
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

                {/* Making-Of Video Showcase (Frosted Glass Panel) */}
                <div className="lg:col-span-5">
                  <div className="glass-panel overflow-hidden rounded-3xl p-3">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-terracotta-800 via-terracotta-700 to-earth-900 flex flex-col items-center justify-center p-6 text-center text-white">
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm border border-white/30">
                        <Play className="h-7 w-7 fill-white text-white ml-1" />
                      </div>
                      <p className="font-display text-xl font-bold">
                        Behind the Crafts
                      </p>
                    </div>
                    <div className="flex items-center justify-between px-2 pt-3 pb-1 text-xs text-earth-600">
                      <span className="flex items-center gap-1.5 font-medium text-earth-800">
                        <HeartHandshake className="h-4 w-4 shrink-0 text-terracotta-600" />
                        <span>
                          Supporting{" "}
                          <img
                            src="/logos/samruddhi-logo-inline.png"
                            alt="Samruddhi"
                            className="mx-0.5 inline-block h-[1.15em] w-auto align-[-0.14em]"
                          />{" "}
                          SHG Women
                        </span>
                      </span>
                      <span>2026 Edition</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Scan of Joy & Stalls */}
          <section className="relative">
            <div className="mx-auto max-w-6xl px-4 pb-12 pt-2 sm:px-6 sm:pb-14 sm:pt-4">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="glass-panel flex flex-col rounded-3xl p-5 sm:p-6">
                <div className="flex items-center gap-2 text-terracotta-700 font-semibold text-sm mb-2">
                  <Sparkles className="h-4 w-4" />
                  Scan of Joy (SoJ)
                </div>
                <p className="text-xs text-earth-600 leading-relaxed mb-4">
                  Add a personal touch to your anonymous gift. When your
                  recipient scans the gift QR code and signs in with their BITS
                  Google email, they unlock your surprise — your identity stays
                  hidden.
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-white/75 p-3 border border-earth-200/70">
                    <Music className="h-4 w-4 text-terracotta-600 mb-1.5" />
                    <p className="font-semibold text-earth-900 text-xs">
                      Spotify Song
                    </p>
                    <p className="mt-0.5 text-[11px] text-earth-600 leading-snug">
                      Dedicate a track by search or link
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/75 p-3 border border-earth-200/70">
                    <ImageIcon className="h-4 w-4 text-terracotta-600 mb-1.5" />
                    <p className="font-semibold text-earth-900 text-xs">
                      Photo
                    </p>
                    <p className="mt-0.5 text-[11px] text-earth-600 leading-snug">
                      Share a memory, safely compressed
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/75 p-3 border border-earth-200/70">
                    <Mic className="h-4 w-4 text-terracotta-600 mb-1.5" />
                    <p className="font-semibold text-earth-900 text-xs">
                      Voice Note
                    </p>
                    <p className="mt-0.5 text-[11px] text-earth-600 leading-snug">
                      Record live or upload an audio clip
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/75 p-3 border border-earth-200/70">
                    <MessageSquare className="h-4 w-4 text-terracotta-600 mb-1.5" />
                    <p className="font-semibold text-earth-900 text-xs">
                      Short Note
                    </p>
                    <p className="mt-0.5 text-[11px] text-earth-600 leading-snug">
                      Write a kind anonymous message
                    </p>
                  </div>
                </div>

                <div className="mt-auto pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-earth-100 pt-3.5">
                    <p className="text-xs font-medium text-earth-700">
                      Lost your QR? Access it here.
                    </p>
                    <Link
                      href="/soj"
                      className="btn-primary shrink-0 text-xs py-2 px-3.5"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Open SoJ
                    </Link>
                  </div>
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-5 sm:p-6">
                <div className="flex items-center gap-2 text-terracotta-700 font-semibold text-sm mb-3.5">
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

      <footer className="border-t border-white/70 bg-cream/70 backdrop-blur-md px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row sm:items-center">
            <div className="text-center sm:text-left">
              <p className="font-display text-base font-bold text-earth-900">
                Crafts of Joy
              </p>
              <p className="mt-0.5 max-w-md text-[11px] leading-snug text-earth-600">
                An event under Joy of Giving Week (JOGW) by Nirmaan Goa Chapter,
                BITS Pilani K.K. Birla Goa Campus. Handcrafted by Samruddhi SHG.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <img
                src="/logos/nirmaan-logo.png"
                alt="Nirmaan.org"
                className="h-7 sm:h-8 w-auto object-contain"
              />
              <span className="hidden sm:block h-5 w-px bg-earth-200" aria-hidden="true" />
              <img
                src="/logos/jogw-logo.png"
                alt="JOGW — Joy of Giving Week"
                className="h-8 sm:h-9 w-auto object-contain"
              />
              <span className="hidden sm:block h-5 w-px bg-earth-200" aria-hidden="true" />
              <img
                src="/logos/samruddhi-logo-inline.png"
                alt="Samruddhi SHG"
                className="h-4 sm:h-5 w-auto object-contain"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col items-center justify-between gap-2.5 border-t border-earth-100 pt-3.5 text-xs text-earth-600 sm:flex-row">
            <p className="text-[11px] text-center sm:text-left">
              &copy; 2026 Nirmaan Goa Chapter &middot; All rights reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-[11px] font-medium text-earth-600 mr-0.5">
                Follow us:
              </span>
              <a
                href="https://www.instagram.com/nirmaangoa/"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 rounded-full border border-earth-200 bg-cream/60 px-2.5 py-1 text-[11px] font-semibold text-earth-800 hover:border-terracotta-300 hover:bg-terracotta-50/50 transition"
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white shrink-0">
                  <Instagram className="h-2.5 w-2.5" />
                </span>
                <span>@nirmaangoa</span>
              </a>
              <a
                href="https://www.instagram.com/samruddhi.nirmaangoa/"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 rounded-full border border-earth-200 bg-cream/60 px-2.5 py-1 text-[11px] font-semibold text-earth-800 hover:border-terracotta-300 hover:bg-terracotta-50/50 transition"
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white shrink-0">
                  <Instagram className="h-2.5 w-2.5" />
                </span>
                <span>@samruddhi.nirmaangoa</span>
              </a>
            </div>
          </div>
        </div>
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
    </div>
  );
}
