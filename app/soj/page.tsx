"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Gift,
  Image as ImageIcon,
  LogOut,
  Mic,
  Music,
  RefreshCw,
} from "lucide-react";
import {
  Alert,
  ArtBlob,
  Badge,
  Button,
  Card,
  Input,
  Navbar,
  PageBackground,
  Panel,
  buttonClasses,
} from "@/components/ui";
import { ALLOWED_DOMAIN, formatDateTime } from "@/lib/constants";
import { SafeRecipientSoj } from "@/lib/types";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase";
import { isValidBitsEmail } from "@/lib/id-validator";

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
          setError(data.error || "Unable to load your Scan of Joy. Please refresh and try again.");
          setSojItems([]);
          return;
        }
        setSojItems((data.sojItems || []) as SafeRecipientSoj[]);
      } catch {
        setError("Network error while loading your Scan of Joy. Check your connection and try again.");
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
            session: {
              access_token?: string;
              user?: { email?: string | null };
            } | null
          ) => {
            if (!active) return;
            if (session?.access_token && session.user?.email) {
              const email = session.user.email.trim().toLowerCase();
              if (!isValidBitsEmail(email)) {
                setUserEmail("");
                setAccessToken("");
                setSojItems([]);
                setError(
                  `Only ${ALLOWED_DOMAIN} accounts can access Scan of Joy. Sign in with your BITS Goa email.`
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
        setError("Google sign-in is not configured yet. Contact the stall admin.");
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
      setError("Could not start Google sign-in. Try again in a moment.");
      setLoggingIn(false);
    }
  }

  async function handleDemoLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const clean = demoEmailInput.trim().toLowerCase();
    if (!isValidBitsEmail(clean)) {
      setError(`Enter a valid ${ALLOWED_DOMAIN} email address.`);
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
    <PageBackground theme="moss">
      <Navbar showAdminLink={false} />

      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {!checked ? (
          <Card padding="lg" className="max-w-xl text-center text-body text-ink-2">
            Loading Scan of Joy...
          </Card>
        ) : !userEmail ? (
          <Card padding="lg" className="max-w-lg text-center space-y-5">
            <ArtBlob variant="gift" />
            <h1 className="font-display text-heading font-semibold text-ink">
              Scan of <em className="italic text-accent-text">Joy</em>
            </h1>
            <p className="mx-auto max-w-[46ch] text-body text-ink-2">
              Someone gifted you a handmade Craft of Joy with a personalized
              song, photo, voice note, or anonymous message. Sign in with your
              BITS Google email to unlock gifts sent to you.
            </p>

            {error && (
              <Alert variant="danger" className="text-left">
                {error}
              </Alert>
            )}

            <div className="pt-2">
              {isSupabaseClientConfigured ? (
                <Button
                  variant="primary"
                  size="lg"
                  loading={loggingIn}
                  onClick={handleGoogleLogin}
                  className="w-full"
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  {loggingIn ? "Redirecting..." : "Login with BITS Google"}
                </Button>
              ) : (
                <form onSubmit={handleDemoLogin} className="space-y-4 text-left">
                  <Input
                    label="Recipient email (Demo Mode)"
                    type="email"
                    value={demoEmailInput}
                    onChange={(e) => setDemoEmailInput(e.target.value)}
                    placeholder={`f20251103${ALLOWED_DOMAIN}`}
                    required
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    Unlock gifts
                  </Button>
                </form>
              )}
            </div>

            <p className="text-small text-ink-2">
              Restricted to {ALLOWED_DOMAIN} accounts.
            </p>
          </Card>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            <Card padding="md">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="font-display text-heading font-semibold text-ink">
                    Your gift <em className="italic text-accent-text">dedications</em>
                  </h1>
                  <p className="mt-1 truncate text-small text-ink-2">
                    Signed in as {userEmail}.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      fetchSoj(
                        accessToken
                          ? { token: accessToken }
                          : { demoEmail: userEmail }
                      )
                    }
                    leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
                  >
                    Refresh
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleLogout}
                    leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                  >
                    Switch
                  </Button>
                </div>
              </div>
            </Card>

            {error && <Alert variant="danger">{error}</Alert>}

            {loading ? (
              <Panel padding="lg" className="text-center text-body text-ink-2">
                Loading your Scan of Joy messages...
              </Panel>
            ) : sojItems.length === 0 ? (
              <Panel padding="lg" className="text-center space-y-4">
                <ArtBlob variant="ribbon" />
                <p className="font-display text-2xl font-semibold text-ink">
                  No approved Scan of Joy messages yet
                </p>
                <p className="mx-auto max-w-[46ch] text-body text-ink-2">
                  If someone sent you a gift with a Scan of Joy, it will appear
                  here once approved by the Crafts of Joy team.
                </p>
                <Link
                  href="/"
                  className={buttonClasses({ variant: "link" })}
                >
                  Return to home
                </Link>
              </Panel>
            ) : (
              <div className="space-y-6">
                <p className="text-small font-semibold text-ink-2 px-1">
                  {sojItems.length} dedicated gift{sojItems.length === 1 ? "" : "s"} found.
                </p>

                {sojItems.map((item, idx) => (
                  <Card key={item.id} padding="none">
                    <div className="border-b hairline-divider bg-soft/60 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Gift className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                        <p className="text-small font-bold text-ink">
                          {sojItems.length > 1 ? `Gift ${idx + 1}: ` : ""}
                          Came with{" "}
                          <span className="text-accent-text">
                            {item.items
                              .map((p) => `${p.quantity}x ${p.name}`)
                              .join(", ")}
                          </span>
                        </p>
                      </div>
                      <Badge variant="neutral">
                        {item.mess}, {formatDateTime(item.created_at)}
                      </Badge>
                    </div>

                    <div className="p-6 space-y-6">
                      {item.soj_spotify_track_id && (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Music className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                              <div className="min-w-0">
                                <p className="truncate text-base font-bold text-ink">
                                  {item.soj_spotify_title}
                                </p>
                                <p className="truncate text-small text-ink-2">
                                  {item.soj_spotify_artist}
                                </p>
                              </div>
                            </div>
                            {item.soj_spotify_url && (
                              <a
                                href={item.soj_spotify_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={buttonClasses({ variant: "link" })}
                              >
                                Open in Spotify
                                <ExternalLink className="h-4 w-4" aria-hidden="true" />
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

                      {item.soj_photo_url && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="inline-flex items-center gap-1.5 text-small font-bold text-ink">
                              <ImageIcon className="h-4 w-4 text-accent-text" aria-hidden="true" />
                              Photo for you
                            </p>
                            <a
                              href={item.soj_photo_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonClasses({ variant: "link" })}
                            >
                              View full size
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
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
                              className="max-h-[460px] w-full rounded-2xl bg-soft/30 object-contain"
                            />
                          </a>
                        </div>
                      )}

                      {item.soj_audio_url && (
                        <div className="rounded-2xl bg-soft/50 p-4 space-y-2">
                          <p className="inline-flex items-center gap-1.5 text-small font-bold text-ink">
                            <Mic className="h-4 w-4 text-accent-text" aria-hidden="true" />
                            Voice message
                          </p>
                          <audio
                            controls
                            preload="metadata"
                            src={item.soj_audio_url}
                            className="w-full"
                          />
                        </div>
                      )}

                      {item.soj_note && (
                        <div className="border-t hairline-divider pt-5">
                          <p className="text-small font-bold text-ink-2 mb-1">
                            Anonymous note
                          </p>
                          <p className="text-body text-ink leading-relaxed whitespace-pre-wrap max-w-[60ch]">
                            &ldquo;{item.soj_note}&rdquo;
                          </p>
                        </div>
                      )}

                      <p className="text-small text-ink-2 text-right">
                        Sent anonymously with love via Crafts of Joy (JOGW).
                      </p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </PageBackground>
  );
}
