"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Gift,
  Image as ImageIcon,
  LogOut,
  MessageSquare,
  Mic,
  Music,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { JogwLoader, JogwSpinner } from "@/components/JogwLoader";
import { ALLOWED_DOMAIN, formatDateTime } from "@/lib/constants";
import { SafeRecipientSoj } from "@/lib/types";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase";
import { isValidBitsEmail } from "@/lib/id-validator";

const GIFT_ACCENTS = [
  {
    stripe: "border-2 border-terracotta-400",
    headerBg: "bg-terracotta-50/80 border-b-terracotta-200",
    chip: "border-terracotta-200 bg-terracotta-50 text-terracotta-900 hover:bg-terracotta-100",
    numBadge: "bg-terracotta-600 text-white",
    dividerBadge: "border-terracotta-200 bg-terracotta-50 text-terracotta-800",
  },
  {
    stripe: "border-2 border-amber-400",
    headerBg: "bg-amber-50/80 border-b-amber-200",
    chip: "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100",
    numBadge: "bg-amber-600 text-white",
    dividerBadge: "border-amber-200 bg-amber-50 text-amber-800",
  },
  {
    stripe: "border-2 border-emerald-500",
    headerBg: "bg-emerald-50/80 border-b-emerald-200",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
    numBadge: "bg-emerald-600 text-white",
    dividerBadge: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
];

export default function RecipientSojPage() {
  const [checked, setChecked] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [sojItems, setSojItems] = useState<SafeRecipientSoj[]>([]);
  const [loading, setLoading] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [demoEmailInput, setDemoEmailInput] = useState("");
  const [error, setError] = useState("");

  const fetchSoj = useCallback(
    async (opts: { token?: string; demoEmail?: string }) => {
      setLoading(true);
      setError("");
      try {
        const headers: Record<string, string> = {};
        if (opts.token) {
          headers.Authorization = `Bearer ${opts.token}`;
        } else if (opts.demoEmail) {
          headers["x-demo-email"] = opts.demoEmail;
        }
        const res = await fetch("/api/soj", {
          headers,
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Unable to load your Scan of Joy.");
          setSojItems([]);
          return;
        }
        setSojItems((data.sojItems || []) as SafeRecipientSoj[]);
      } catch {
        setError("Network error while loading your Scan of Joy.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    async function init() {
      if (isSupabaseClientConfigured) {
        const sb = getSupabaseBrowserClient();
        if (sb) {
          const handleSession = async (
            session: { access_token?: string; user?: { email?: string | null } } | null
          ) => {
            if (!active) return;
            if (session?.access_token && session.user?.email) {
              const email = session.user.email.trim().toLowerCase();
              if (!isValidBitsEmail(email)) {
                setUserEmail("");
                setAccessToken("");
                setSojItems([]);
                setError(
                  `Only ${ALLOWED_DOMAIN} accounts can access Scan of Joy. Please sign in with your BITS Goa email.`
                );
                await sb.auth.signOut();
                return;
              }
              setUserEmail(email);
              setAccessToken(session.access_token);
              await fetchSoj({ token: session.access_token });
            } else {
              setUserEmail("");
              setAccessToken("");
              setSojItems([]);
            }
          };

          const { data: sub } = sb.auth.onAuthStateChange(
            async (_event, session) => {
              await handleSession(session);
            }
          );
          unsubscribe = () => sub.subscription.unsubscribe();

          const {
            data: { session },
          } = await sb.auth.getSession();
          await handleSession(session);
        }
      } else {
        const saved = sessionStorage.getItem("coj_soj_demo_email");
        if (saved && isValidBitsEmail(saved) && active) {
          setUserEmail(saved);
          await fetchSoj({ demoEmail: saved });
        }
      }
      if (active) setChecked(true);
    }

    init();
    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [fetchSoj]);

  async function handleGoogleLogin() {
    setError("");
    setLoggingIn(true);
    try {
      const sb = getSupabaseBrowserClient();
      if (!sb) {
        setError("Google Sign-In is not configured.");
        setLoggingIn(false);
        return;
      }
      const redirectTo = `${window.location.origin}/soj`;
      const { error: authErr } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
            hd: ALLOWED_DOMAIN.replace(/^@/, ""),
          },
        },
      });
      if (authErr) {
        setError(authErr.message);
        setLoggingIn(false);
      }
    } catch {
      setError("Could not start Google Sign-In.");
      setLoggingIn(false);
    }
  }

  async function handleDemoLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const clean = demoEmailInput.trim().toLowerCase();
    if (!isValidBitsEmail(clean)) {
      setError(`Please enter a valid ${ALLOWED_DOMAIN} email.`);
      return;
    }
    sessionStorage.setItem("coj_soj_demo_email", clean);
    setUserEmail(clean);
    await fetchSoj({ demoEmail: clean });
  }

  async function handleLogout() {
    if (isSupabaseClientConfigured) {
      const sb = getSupabaseBrowserClient();
      if (sb) await sb.auth.signOut();
    } else {
      sessionStorage.removeItem("coj_soj_demo_email");
    }
    setUserEmail("");
    setAccessToken("");
    setSojItems([]);
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar showAdminLink={false} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {!checked ? (
          <div className="rounded-2xl border border-earth-200 bg-white p-10 shadow-sm">
            <JogwLoader label="Loading Scan of Joy..." />
          </div>
        ) : !userEmail ? (
          <div className="mx-auto max-w-md rounded-3xl border border-earth-200 bg-white p-6 sm:p-8 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-terracotta-50 text-terracotta-600">
              <Sparkles className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-earth-900">
              Scan of Joy (SoJ)
            </h1>
            <p className="mt-2 text-sm text-earth-600 leading-relaxed">
              Someone gifted you a handmade Craft of Joy with a{" "}
              <strong>personalized Scan of Joy</strong> — a song, photo, voice
              note, or anonymous message! Sign in with your{" "}
              <strong>BITS Google email</strong> to unlock gifts sent to you.
            </p>

            {error && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <div className="mt-6">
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
                      Login with BITS Google
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              ) : (
                <form onSubmit={handleDemoLogin} className="space-y-3 text-left">
                  <label className="block text-xs font-semibold text-earth-700">
                    Recipient Email (Demo Mode)
                  </label>
                  <input
                    type="email"
                    value={demoEmailInput}
                    onChange={(e) => setDemoEmailInput(e.target.value)}
                    placeholder={`f20251103${ALLOWED_DOMAIN}`}
                    className="input-field"
                    required
                  />
                  <button type="submit" className="btn-primary w-full py-3">
                    Unlock My Scan of Joy
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-earth-600">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              Restricted to{" "}
              <code className="rounded bg-earth-100 px-1.5 py-0.5 font-mono text-earth-800">
                {ALLOWED_DOMAIN}
              </code>{" "}
              accounts.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Signed-in Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-earth-200 bg-white px-5 py-4 shadow-sm">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta-700">
                  Scan of Joy
                </p>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-earth-900">
                  Your Gift Dedications
                </h1>
                <p className="truncate text-xs text-earth-600">
                  Signed in as <strong className="text-earth-900">{userEmail}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    fetchSoj(
                      accessToken
                        ? { token: accessToken }
                        : { demoEmail: userEmail }
                    )
                  }
                  className="btn-secondary text-xs py-2 px-3"
                >
                  {loading ? (
                    <JogwSpinner size="xs" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-full border border-earth-200 bg-white px-3 py-2 text-xs font-semibold text-earth-700 hover:bg-earth-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Switch
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              <div className="rounded-2xl border border-earth-200 bg-white p-10 shadow-sm">
                <JogwLoader label="Unlocking your Scan of Joy messages..." />
              </div>
            ) : sojItems.length === 0 ? (
              <div className="rounded-2xl border border-earth-200 bg-white p-8 sm:p-10 text-center shadow-sm">
                <Music className="mx-auto mb-3 h-10 w-10 text-earth-600/50" />
                <p className="font-display text-lg font-bold text-earth-900">
                  No approved Scan of Joy messages yet
                </p>
                <p className="mt-1.5 text-sm text-earth-600 max-w-md mx-auto">
                  If someone sent you a gift with a Scan of Joy, it will appear
                  right here once reviewed and approved by our Crafts of Joy
                  team.
                </p>
                <Link href="/" className="btn-secondary mt-5 inline-flex text-xs">
                  Visit Crafts of Joy Home
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Quick Jump Overview (when 2+ gifts exist) */}
                {sojItems.length > 1 && (
                  <div className="rounded-2xl border border-earth-200 bg-white p-4 shadow-sm space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-earth-600">
                      {sojItems.length} Dedicated Gifts Found — Tap to jump to a gift
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sojItems.map((item, idx) => {
                        const accent = GIFT_ACCENTS[idx % GIFT_ACCENTS.length];
                        const shortItems = item.items
                          .map((p) => `${p.quantity}× ${p.name}`)
                          .join(", ");
                        return (
                          <a
                            key={item.id}
                            href={`#soj-gift-${idx + 1}`}
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${accent.chip}`}
                          >
                            <span
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${accent.numBadge}`}
                            >
                              {idx + 1}
                            </span>
                            <span className="max-w-[200px] truncate">{shortItems}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* All Gifts Rendered Together with Clear Color-Coded Separation */}
                <div className="space-y-8">
                  {sojItems.map((item, idx) => {
                    const accent = GIFT_ACCENTS[idx % GIFT_ACCENTS.length];
                    return (
                      <div key={item.id} id={`soj-gift-${idx + 1}`} className="scroll-mt-24 space-y-4">
                        {idx > 0 && (
                          <div className="flex items-center gap-3 py-1" aria-hidden="true">
                            <div className="h-px flex-1 bg-earth-200" />
                            <span
                              className={`rounded-full border px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest ${accent.dividerBadge}`}
                            >
                              Gift {idx + 1} of {sojItems.length}
                            </span>
                            <div className="h-px flex-1 bg-earth-200" />
                          </div>
                        )}

                        <article
                          className={`overflow-hidden rounded-3xl ${accent.stripe} bg-white shadow-md`}
                        >
                          {/* Distinct Product Attribution Header */}
                          <div
                            className={`border-b ${accent.headerBg} px-5 py-4 sm:px-6 space-y-2`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${accent.numBadge}`}
                              >
                                <Gift className="h-3.5 w-3.5" />
                                Gift {idx + 1} of {sojItems.length}
                              </span>
                              <span className="rounded-full border border-earth-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-earth-700">
                                {item.mess} · {formatDateTime(item.created_at)}
                              </span>
                            </div>

                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-earth-600">
                                This Scan of Joy came with
                              </p>
                              <h2 className="font-display text-xl sm:text-2xl font-bold text-earth-900 leading-snug">
                                {item.items
                                  .map((p) => `${p.quantity}× ${p.name}`)
                                  .join(", ")}
                              </h2>
                            </div>

                            {/* Included Content Pills */}
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {item.soj_spotify_track_id && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-earth-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-earth-800">
                                  <Music className="h-3 w-3 text-emerald-600" />
                                  Song
                                </span>
                              )}
                              {item.soj_photo_url && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-earth-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-earth-800">
                                  <ImageIcon className="h-3 w-3 text-terracotta-600" />
                                  Photo
                                </span>
                              )}
                              {item.soj_audio_url && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-earth-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-earth-800">
                                  <Mic className="h-3 w-3 text-terracotta-600" />
                                  Voice Message
                                </span>
                              )}
                              {item.soj_note && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-earth-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-earth-800">
                                  <MessageSquare className="h-3 w-3 text-amber-600" />
                                  Note
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="p-5 sm:p-6 space-y-5">
                            {/* Spotify Player */}
                            {item.soj_spotify_track_id && (
                              <div className="rounded-2xl border border-earth-200 bg-cream/30 p-4 space-y-3">
                                <div className="flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Music className="h-4 w-4 shrink-0 text-emerald-600" />
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-bold text-earth-900">
                                        {item.soj_spotify_title}
                                      </p>
                                      <p className="truncate text-xs text-earth-600">
                                        {item.soj_spotify_artist}
                                      </p>
                                    </div>
                                  </div>
                                  {item.soj_spotify_url && (
                                    <a
                                      href={item.soj_spotify_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="shrink-0 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                                    >
                                      Open in Spotify
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                </div>

                                <iframe
                                  title={`Spotify song: ${item.soj_spotify_title || "Dedicated song"}`}
                                  src={`https://open.spotify.com/embed/track/${item.soj_spotify_track_id}?utm_source=generator`}
                                  width="100%"
                                  height="152"
                                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                                  loading="lazy"
                                  className="rounded-2xl border-0"
                                />
                              </div>
                            )}

                            {/* Photo Dedication */}
                            {item.soj_photo_url && (
                              <div className="rounded-2xl border border-earth-200 bg-cream/30 p-4 space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-terracotta-700">
                                    <ImageIcon className="h-3.5 w-3.5" />
                                    A Photo For You
                                  </p>
                                  <a
                                    href={item.soj_photo_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-terracotta-700 hover:underline"
                                  >
                                    View full size
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                                <a
                                  href={item.soj_photo_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block"
                                >
                                  <img
                                    src={item.soj_photo_url}
                                    alt="Dedicated Scan of Joy photo"
                                    className="max-h-[460px] w-full rounded-xl border border-earth-200 bg-white object-contain"
                                  />
                                </a>
                              </div>
                            )}

                            {/* Voice Message */}
                            {item.soj_audio_url && (
                              <div className="rounded-2xl border border-earth-200 bg-cream/50 p-4 space-y-2">
                                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-terracotta-700">
                                  <Mic className="h-3.5 w-3.5" />
                                  Voice Message
                                </p>
                                <audio
                                  controls
                                  preload="metadata"
                                  src={item.soj_audio_url}
                                  className="w-full"
                                />
                              </div>
                            )}

                            {/* Anonymous Note */}
                            {item.soj_note && (
                              <div className="rounded-2xl border border-terracotta-200/70 bg-cream/70 p-4 sm:p-5">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-terracotta-700 mb-1.5">
                                  Anonymous Note For You
                                </p>
                                <p className="text-sm sm:text-base text-earth-900 leading-relaxed whitespace-pre-wrap">
                                  &ldquo;{item.soj_note}&rdquo;
                                </p>
                              </div>
                            )}

                            <p className="text-[11px] text-earth-600 text-right pt-1 border-t border-earth-100">
                              Sent anonymously with love via Crafts of Joy (JOGW)
                            </p>
                          </div>
                        </article>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
