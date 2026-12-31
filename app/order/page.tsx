"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  ExternalLink,
  Gift,
  Link2,
  Minus,
  Music,
  Plus,
  Search,
  Store,
} from "lucide-react";
import {
  Alert,
  ArtBlob,
  Badge,
  Button,
  Card,
  IconButton,
  Input,
  ItemCard,
  Navbar,
  PageBackground,
  PageTheme,
  Select,
  Stepper,
  Textarea,
  buttonClasses,
} from "@/components/ui";
import { ReceiptView } from "@/components/ReceiptView";
import { SojMediaInputs } from "@/components/SojMediaInputs";
import {
  ALLOWED_DOMAIN,
  HOSTELS,
  MESSES,
  formatINR,
} from "@/lib/constants";
import {
  deriveEmailFromId,
  isValidBitsEmail,
  isValidPhone,
  validateBuyerIdMatchesEmail,
} from "@/lib/id-validator";
import {
  MessName,
  Order,
  ProductWithStock,
  SpotifyTrackSummary,
} from "@/lib/types";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase";

type Step = 1 | 2 | 3 | 4 | 5 | 6;

const STEP_LABELS = [
  "Buyer",
  "Products",
  "Recipient",
  "SoJ",
  "OTP",
  "Receipt",
];

function getStepTheme(step: Step): PageTheme {
  if (step === 2 || step === 4) return "lavender";
  if (step === 3) return "moss";
  if (step === 6) return "rose";
  return "teal";
}

type SafeOrder = Omit<Order, "otp_code">;

export default function OrderPage() {
  const [step, setStep] = useState<Step>(1);
  const [products, setProducts] = useState<ProductWithStock[]>([]);
  const [salesOpen, setSalesOpen] = useState<boolean>(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [mode, setMode] = useState<"supabase" | "demo">("demo");

  // Buyer state
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [mess, setMess] = useState<MessName | "">("");
  const [authChecked, setAuthChecked] = useState(false);

  // Cart state: product_id -> quantity
  const [cart, setCart] = useState<Record<string, number>>({});

  // Recipient state
  const [isSelfGift, setIsSelfGift] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [recipientHostel, setRecipientHostel] = useState("AH1");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [swdConsent, setSwdConsent] = useState(false);

  // Scan of Joy (SoJ) state
  const [sojChoice, setSojChoice] = useState<"yes" | "no" | "">("");
  const [spotifyMode, setSpotifyMode] = useState<"search" | "link">("search");
  const [spotifyQuery, setSpotifyQuery] = useState("");
  const [spotifyResults, setSpotifyResults] = useState<SpotifyTrackSummary[]>([]);
  const [spotifySearching, setSpotifySearching] = useState(false);
  const [spotifySearchMsg, setSpotifySearchMsg] = useState("");
  const [spotifyApiReady, setSpotifyApiReady] = useState(true);
  const [spotifyLinkInput, setSpotifyLinkInput] = useState("");
  const [resolvingLink, setResolvingLink] = useState(false);
  const [selectedTrack, setSelectedTrack] =
    useState<SpotifyTrackSummary | null>(null);
  const [sojNote, setSojNote] = useState("");
  const [sojPhotoPath, setSojPhotoPath] = useState("");
  const [sojPhotoPreview, setSojPhotoPreview] = useState("");
  const [sojPhotoSize, setSojPhotoSize] = useState("");
  const [sojAudioPath, setSojAudioPath] = useState("");
  const [sojAudioPreview, setSojAudioPreview] = useState("");
  const [sojAudioSize, setSojAudioSize] = useState("");
  const [sojMediaBusy, setSojMediaBusy] = useState(false);

  // Order / OTP state
  const [placedOrder, setPlacedOrder] = useState<SafeOrder | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [emailStatus, setEmailStatus] = useState<string>("");

  const activeTheme = getStepTheme(step);

  // Load catalog & check user session
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/catalog", { cache: "no-store" });
        const data = await res.json();
        setProducts(data.products || []);
        setSalesOpen(data.salesOpen ?? true);
        setMode(data.mode || "demo");
      } catch {
        setErrorMsg("Unable to load products. Refresh the page and try again.");
      } finally {
        setCatalogLoading(false);
      }

      if (isSupabaseClientConfigured) {
        const sb = getSupabaseBrowserClient();
        if (sb) {
          const {
            data: { user },
          } = await sb.auth.getUser();
          if (user?.email) {
            setBuyerEmail(user.email.toLowerCase());
            setBuyerName(
              (user.user_metadata?.full_name as string) ||
                (user.user_metadata?.name as string) ||
                user.email.split("@")[0]
            );
          }
        }
      } else {
        const saved = sessionStorage.getItem("coj_buyer_session");
        if (saved) {
          try {
            const parsed = JSON.parse(saved) as { name: string; email: string };
            setBuyerName(parsed.name || "");
            setBuyerEmail(parsed.email || "");
          } catch {
            // ignore
          }
        }
      }
      setAuthChecked(true);
    }
    load();
  }, []);

  // Countdown timer for OTP step
  useEffect(() => {
    if (step !== 5 || !placedOrder?.otp_expires_at) return;
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor(
          (new Date(placedOrder.otp_expires_at).getTime() - Date.now()) / 1000
        )
      );
      setSecondsLeft(diff);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [step, placedOrder?.otp_expires_at]);

  const buyerIdCheck = useMemo(() => {
    if (!buyerId.trim() || !buyerEmail.trim()) return null;
    return validateBuyerIdMatchesEmail(buyerId, buyerEmail);
  }, [buyerId, buyerEmail]);

  const recipientIdCheck = useMemo(() => {
    if (!recipientId.trim()) return null;
    return deriveEmailFromId(recipientId);
  }, [recipientId]);

  const selectedItems = useMemo(() => {
    return products
      .filter((p) => (cart[p.id] || 0) > 0)
      .map((p) => ({
        product_id: p.id,
        name: p.name,
        price: p.price,
        quantity: cart[p.id],
      }));
  }, [products, cart]);

  const subtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems]
  );

  function updateQty(productId: string, delta: number, maxAvailable: number) {
    setCart((prev) => {
      const next = Math.max(0, Math.min(maxAvailable, (prev[productId] || 0) + delta));
      return { ...prev, [productId]: next };
    });
  }

  function handleNextFromStep1() {
    setErrorMsg("");
    if (!buyerName.trim()) {
      setErrorMsg("Enter your full name to continue.");
      return;
    }
    if (!isValidBitsEmail(buyerEmail)) {
      setErrorMsg(`Sign in with your ${ALLOWED_DOMAIN} email to continue.`);
      return;
    }
    const idCheck = validateBuyerIdMatchesEmail(buyerId, buyerEmail);
    if (!idCheck.valid) {
      setErrorMsg("Invalid ID. Check that your student ID matches your email.");
      return;
    }
    if (!isValidPhone(buyerPhone)) {
      setErrorMsg("Enter a valid 10-digit phone number.");
      return;
    }
    if (!mess) {
      setErrorMsg("Select the stall where you are standing.");
      return;
    }
    setStep(2);
  }

  function handleNextFromStep2() {
    setErrorMsg("");
    if (selectedItems.length === 0) {
      setErrorMsg("Select at least one product to continue.");
      return;
    }
    if (!swdConsent) {
      setErrorMsg("Tick the SWD account deduction consent box to continue.");
      return;
    }
    setStep(3);
  }

  function handleNextFromStep3() {
    setErrorMsg("");
    if (!isSelfGift) {
      if (!recipientName.trim()) {
        setErrorMsg("Enter the recipient name.");
        return;
      }
      const recCheck = deriveEmailFromId(recipientId);
      if (!recCheck.valid) {
        setErrorMsg("Invalid ID. Check the recipient student ID format.");
        return;
      }
      if (!isValidPhone(recipientPhone)) {
        setErrorMsg("Enter a valid recipient phone number.");
        return;
      }
    }
    setStep(4);
  }

  async function handleSpotifySearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const q = spotifyQuery.trim();
    if (q.length < 2) {
      setSpotifySearchMsg("Enter at least 2 letters to search Spotify.");
      return;
    }
    setSpotifySearching(true);
    setSpotifySearchMsg("");
    try {
      const res = await fetch(
        `/api/spotify/search?q=${encodeURIComponent(q)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      setSpotifyApiReady(data.configured !== false);
      const list = (data.tracks || []) as SpotifyTrackSummary[];
      setSpotifyResults(list);
      if (data.error) {
        setSpotifySearchMsg(data.error);
      } else if (list.length === 0) {
        setSpotifySearchMsg(
          `No Spotify tracks found for "${q}". Try another search or paste a Spotify song link.`
        );
      }
    } catch {
      setSpotifySearchMsg(
        "Could not search Spotify right now. Try pasting a Spotify song link."
      );
    } finally {
      setSpotifySearching(false);
    }
  }

  async function handleResolveSpotifyLink() {
    setSpotifySearchMsg("");
    if (!spotifyLinkInput.trim()) {
      setSpotifySearchMsg("Paste a Spotify song link first.");
      return;
    }
    setResolvingLink(true);
    try {
      const res = await fetch("/api/spotify/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: spotifyLinkInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.track) {
        setSpotifySearchMsg(data.error || "Invalid Spotify track link. Copy the link from Spotify Share.");
        return;
      }
      setSelectedTrack(data.track as SpotifyTrackSummary);
      setSpotifyLinkInput("");
    } catch {
      setSpotifySearchMsg(
        "Could not load that Spotify link. Check it and try again."
      );
    } finally {
      setResolvingLink(false);
    }
  }

  async function handleConfirmOrder() {
    setErrorMsg("");
    if (selectedItems.length === 0) {
      setErrorMsg("Select at least one product to continue.");
      return;
    }
    if (!swdConsent) {
      setErrorMsg("Tick the SWD account deduction consent box before placing your order.");
      return;
    }
    if (!isSelfGift) {
      if (!recipientName.trim()) {
        setErrorMsg("Enter the recipient name.");
        return;
      }
      const recCheck = deriveEmailFromId(recipientId);
      if (!recCheck.valid) {
        setErrorMsg("Invalid ID. Check the recipient student ID format.");
        return;
      }
      if (!isValidPhone(recipientPhone)) {
        setErrorMsg("Enter a valid recipient phone number.");
        return;
      }
      if (!sojChoice) {
        setErrorMsg("Choose whether to add a Scan of Joy or skip it.");
        return;
      }
      if (sojChoice === "yes" && sojMediaBusy) {
        setErrorMsg("Finish recording or wait for your upload to complete.");
        return;
      }
      if (
        sojChoice === "yes" &&
        !selectedTrack &&
        !sojPhotoPath &&
        !sojAudioPath &&
        !sojNote.trim()
      ) {
        setErrorMsg(
          "Add at least one item for your Scan of Joy: a song, photo, voice note, or short message."
        );
        return;
      }
    }

    const wantSoj = !isSelfGift && sojChoice === "yes";

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyer_name: buyerName.trim(),
          buyer_email: buyerEmail.trim().toLowerCase(),
          buyer_id: buyerId.trim().toUpperCase(),
          buyer_phone: buyerPhone.trim(),
          mess,
          is_self_gift: isSelfGift,
          recipient_name: recipientName.trim(),
          recipient_id: recipientId.trim().toUpperCase(),
          recipient_hostel: recipientHostel,
          recipient_phone: recipientPhone.trim(),
          items: selectedItems.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
          })),
          soj_enabled: wantSoj,
          soj_spotify_track_id: wantSoj && selectedTrack ? selectedTrack.id : null,
          soj_spotify_title: wantSoj && selectedTrack ? selectedTrack.title : null,
          soj_spotify_artist: wantSoj && selectedTrack ? selectedTrack.artist : null,
          soj_spotify_album_art:
            wantSoj && selectedTrack ? selectedTrack.albumArt || null : null,
          soj_spotify_url: wantSoj && selectedTrack ? selectedTrack.url : null,
          soj_note: wantSoj && sojNote.trim() ? sojNote.trim().slice(0, 250) : null,
          soj_photo_path: wantSoj && sojPhotoPath ? sojPhotoPath : null,
          soj_audio_path: wantSoj && sojAudioPath ? sojAudioPath : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not place order. Try again.");
        return;
      }
      setPlacedOrder(data.order as SafeOrder);
      setStep(5);
    } catch {
      setErrorMsg("Network error while placing order. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!placedOrder) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/orders/${placedOrder.id}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp: otpInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Invalid OTP. Ask the stall admin for the current code.");
        return;
      }
      setPlacedOrder(data.order as SafeOrder);
      setEmailStatus(data.emailStatus || "");
      setStep(6);
    } catch {
      setErrorMsg("Network error while verifying OTP. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function formatCountdown(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  if (catalogLoading || !authChecked) {
    return (
      <PageBackground theme="teal">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-8 text-body text-ink-2">
          Loading Crafts of Joy stall catalog...
        </div>
      </PageBackground>
    );
  }

  if (!buyerEmail) {
    return (
      <PageBackground theme="teal">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <Card padding="lg" className="max-w-md text-center space-y-4">
            <ArtBlob variant="ribbon" />
            <h1 className="font-display text-heading font-semibold text-ink">
              Sign in required
            </h1>
            <p className="text-body text-ink-2">
              Sign in with your {ALLOWED_DOMAIN} account on the home page before
              placing an order.
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Go home
              </Link>
            </div>
          </Card>
        </main>
      </PageBackground>
    );
  }

  return (
    <PageBackground theme={activeTheme}>
      <Navbar />

      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-10 space-y-6">
        <div className="mx-auto max-w-card space-y-6">
          {/* Progress Stepper */}
          <Stepper steps={STEP_LABELS} currentStep={step} className="no-print px-1" />

          {/* Closed Sales Banner */}
          {!salesOpen && step < 5 && (
            <Alert variant="warning" title="Sales are currently closed" className="no-print">
              Orders can only be placed during stall hours when the admin opens
              sales. Check back at the stall.
            </Alert>
          )}

          {/* Mode Notice */}
          {mode === "demo" && step === 1 && (
            <Alert variant="info" className="no-print">
              Demo Mode is running with local sample stock because Supabase keys
              are not configured yet. Test OTPs appear live on the{" "}
              <Link href="/admin/otp" className="underline text-accent-text font-semibold" target="_blank">
                Admin OTP page
              </Link>
              .
            </Alert>
          )}

          {errorMsg && (
            <Alert variant="danger" className="no-print">
              {errorMsg}
            </Alert>
          )}

          {/* STEP 1: Buyer Details (teal) */}
          {step === 1 && (
            <Card padding="lg">
              <div className="grid gap-8 md:grid-cols-12 items-start">
                <div className="md:col-span-8 space-y-6">
                  <div>
                    <h1 className="font-display text-display font-semibold text-ink">
                      Buyer <em className="italic text-accent-text">details</em>
                    </h1>
                    <p className="mt-1 text-body text-ink-2">
                      Confirm your student details and select your current stall.
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input label="Full name" type="text" value={buyerName} readOnly disabled />
                    <Input label={`Logged-in email (${ALLOWED_DOMAIN})`} type="email" value={buyerEmail} readOnly disabled />
                    <Input
                      label="Student ID"
                      type="text"
                      className="uppercase font-mono"
                      value={buyerId}
                      onChange={(e) => setBuyerId(e.target.value)}
                      placeholder="2025B7PS1103G"
                      error={buyerIdCheck && !buyerIdCheck.valid ? "Invalid ID. Check that it matches your email." : undefined}
                      hint={buyerIdCheck && buyerIdCheck.valid ? `Verified match: ${buyerIdCheck.email}` : undefined}
                    />
                    <Input
                      label="Phone number"
                      type="tel"
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="9876543210"
                    />
                  </div>

                  <div>
                    <p className="mb-2 block text-sm font-semibold text-ink">
                      Select stall where you are standing
                    </p>
                    <div className="grid grid-cols-3 gap-3">
                      {MESSES.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setMess(m);
                            setCart({});
                          }}
                          className={`flex flex-col items-center gap-1.5 rounded-3xl px-3 py-4 text-small font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 ${
                            mess === m
                              ? "bg-accent text-white shadow-accent"
                              : "bg-soft text-ink hover:bg-blob/60"
                          }`}
                        >
                          <Store className="h-5 w-5" aria-hidden="true" />
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="hidden md:flex md:col-span-4 justify-center pt-6">
                  <ArtBlob variant="balloons" />
                </div>
              </div>

              <div className="mt-8 flex items-center justify-between gap-4 border-t hairline-divider pt-6">
                <Link href="/" className={buttonClasses({ variant: "link" })}>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </Link>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleNextFromStep1}
                  disabled={!salesOpen}
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Select products
                </Button>
              </div>
            </Card>
          )}

          {/* STEP 2: Select Products (lavender) */}
          {step === 2 && (
            <Card padding="lg" className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-display font-semibold text-ink">
                    Select <em className="italic text-accent-text">products</em>
                  </h1>
                  <p className="mt-1 text-body text-ink-2">
                    Choose the handmade gifts you would like to send.
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-small font-semibold text-ink-2">Subtotal</p>
                  <p className="font-display text-3xl font-semibold tabular-nums text-accent-text leading-none">
                    {formatINR(subtotal)}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => {
                  const aggAvail =
                    (product.reserve ?? 0) +
                    MESSES.reduce(
                      (sum, m) => sum + product.stock[m].available,
                      0
                    );
                  const aggUndelivered = MESSES.reduce(
                    (sum, m) => sum + (product.stock[m].not_delivered ?? 0),
                    0
                  );
                  const available =
                    aggUndelivered >= aggAvail
                      ? 0
                      : Math.max(0, aggAvail - aggUndelivered);
                  const qty = cart[product.id] || 0;
                  const outOfStock = available <= 0;

                  return (
                    <ItemCard
                      key={product.id}
                      illustration={<Gift className="h-8 w-8" aria-hidden="true" />}
                      title={product.name}
                      detail={product.description}
                      meta={formatINR(product.price)}
                      selected={qty > 0}
                      muted={outOfStock}
                      action={
                        outOfStock ? (
                          <Badge variant="danger">Out of stock</Badge>
                        ) : (
                          <div className="flex items-center gap-2 rounded-full bg-soft p-1">
                            <IconButton
                              label={`Decrease quantity of ${product.name}`}
                              variant="ghost"
                              size="sm"
                              onClick={() => updateQty(product.id, -1, available)}
                              disabled={qty === 0}
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </IconButton>
                            <span className="w-6 text-center text-base font-bold tabular-nums text-ink">
                              {qty}
                            </span>
                            <IconButton
                              label={`Increase quantity of ${product.name}`}
                              variant="ghost"
                              size="sm"
                              onClick={() => updateQty(product.id, 1, available)}
                              disabled={qty >= available}
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </IconButton>
                          </div>
                        )
                      }
                    />
                  );
                })}
              </div>

              <label className="flex items-start gap-3 border-t hairline-divider pt-6 cursor-pointer">
                <input
                  type="checkbox"
                  checked={swdConsent}
                  onChange={(e) => setSwdConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-ink/30 text-accent focus:ring-accent/30"
                />
                <span className="text-body text-ink leading-relaxed">
                  The amount will be deducted from SWD account. I give my consent
                  to deduct <strong className="tabular-nums">{formatINR(subtotal)}</strong> from
                  my SWD account.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t hairline-divider pt-6">
                <Button
                  variant="link"
                  onClick={() => setStep(1)}
                  leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                >
                  Buyer details
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleNextFromStep2}
                  disabled={selectedItems.length === 0 || !swdConsent}
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Recipient details ({formatINR(subtotal)})
                </Button>
              </div>
            </Card>
          )}

          {/* STEP 3: Recipient Details (moss) */}
          {step === 3 && (
            <Card padding="lg">
              <div className="grid gap-8 md:grid-cols-12 items-start">
                <div className="md:col-span-8 space-y-6">
                  <div>
                    <h1 className="font-display text-display font-semibold text-ink">
                      Recipient <em className="italic text-accent-text">details</em>
                    </h1>
                    <p className="mt-1 text-body text-ink-2">
                      Your Crafts of Joy gift stays anonymous.
                    </p>
                  </div>

                  <label className="flex items-center gap-3 rounded-3xl bg-soft p-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSelfGift}
                      onChange={(e) => setIsSelfGift(e.target.checked)}
                      className="h-4 w-4 rounded border-ink/30 text-accent focus:ring-accent/30"
                    />
                    <span className="text-base font-semibold text-ink">
                      Gift to myself
                    </span>
                  </label>

                  {!isSelfGift && (
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Input
                        label="Recipient name"
                        type="text"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Meera Nair"
                      />
                      <Input
                        label="Recipient student ID"
                        type="text"
                        className="uppercase font-mono"
                        value={recipientId}
                        onChange={(e) => setRecipientId(e.target.value)}
                        placeholder="2025H1030131G"
                        error={
                          recipientIdCheck && !recipientIdCheck.valid
                            ? "Invalid ID. Check the campus student ID format."
                            : undefined
                        }
                      />
                      <Select
                        label="Recipient hostel"
                        value={recipientHostel}
                        onChange={(e) => setRecipientHostel(e.target.value)}
                      >
                        {HOSTELS.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </Select>
                      <Input
                        label="Recipient phone number"
                        type="tel"
                        value={recipientPhone}
                        onChange={(e) => setRecipientPhone(e.target.value)}
                        placeholder="9876543211"
                      />
                    </div>
                  )}
                </div>

                <div className="hidden md:flex md:col-span-4 justify-center pt-6">
                  <ArtBlob variant="gift" />
                </div>
              </div>

              <div className="mt-8 flex items-center justify-between gap-4 border-t hairline-divider pt-6">
                <Button
                  variant="link"
                  onClick={() => setStep(2)}
                  leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                >
                  Products
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleNextFromStep3}
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Scan of Joy
                </Button>
              </div>
            </Card>
          )}

          {/* STEP 4: Scan of Joy (lavender) */}
          {step === 4 && (
            <Card padding="lg" className="space-y-6">
              <div>
                <h1 className="font-display text-display font-semibold text-ink">
                  Scan of <em className="italic text-accent-text">Joy</em>
                </h1>
                <p className="mt-1 max-w-[60ch] text-body text-ink-2">
                  Add an optional Spotify song, photo, voice note, or short
                  anonymous message (one per order). When your recipient scans
                  the QR code and signs in with their BITS Google email, they
                  unlock your surprise while your identity stays hidden.
                </p>
              </div>

              {isSelfGift ? (
                <Alert variant="info">
                  You selected Gift to myself, so Scan of Joy is skipped. Place
                  your order below to generate your stall OTP.
                </Alert>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSojChoice("yes")}
                      className={`flex items-start gap-3 rounded-3xl p-5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 ${
                        sojChoice === "yes"
                          ? "bg-accent text-white shadow-accent"
                          : "bg-soft text-ink hover:bg-blob/60"
                      }`}
                    >
                      <Music className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-base font-bold">Yes, add a Scan of Joy</p>
                        <p className={`mt-0.5 text-small ${sojChoice === "yes" ? "text-white/90" : "text-ink-2"}`}>
                          Attach a song, photo, voice note, or message.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSojChoice("no")}
                      className={`flex items-start gap-3 rounded-3xl p-5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 ${
                        sojChoice === "no"
                          ? "bg-accent text-white shadow-accent"
                          : "bg-soft text-ink hover:bg-blob/60"
                      }`}
                    >
                      <ArrowRight className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-base font-bold">No thanks, skip SoJ</p>
                        <p className={`mt-0.5 text-small ${sojChoice === "no" ? "text-white/90" : "text-ink-2"}`}>
                          Place the order without a song or note.
                        </p>
                      </div>
                    </button>
                  </div>

                  {sojChoice === "yes" && (
                    <div className="space-y-8 border-t hairline-divider pt-6">
                      {/* 1. Spotify Song */}
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h2 className="font-display text-subheading font-semibold text-ink">
                            Spotify song (optional)
                          </h2>
                          <div className="inline-flex rounded-full bg-soft p-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSpotifyMode("search");
                                setSpotifySearchMsg("");
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-small font-bold transition ${
                                spotifyMode === "search"
                                  ? "bg-accent text-white"
                                  : "text-ink-2 hover:text-ink"
                              }`}
                            >
                              <Search className="h-3.5 w-3.5" aria-hidden="true" />
                              Search
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSpotifyMode("link");
                                setSpotifySearchMsg("");
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-small font-bold transition ${
                                spotifyMode === "link"
                                  ? "bg-accent text-white"
                                  : "text-ink-2 hover:text-ink"
                              }`}
                            >
                              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Paste link
                            </button>
                          </div>
                        </div>

                        {selectedTrack && (
                          <div className="rounded-3xl bg-success/12 p-4 space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                {selectedTrack.albumArt ? (
                                  <img
                                    src={selectedTrack.albumArt}
                                    alt={selectedTrack.title}
                                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                                  />
                                ) : (
                                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-success/20 text-success">
                                    <Music className="h-5 w-5" aria-hidden="true" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="text-small font-bold text-success">
                                    Selected song
                                  </p>
                                  <p className="truncate text-base font-bold text-ink">
                                    {selectedTrack.title}
                                  </p>
                                  <p className="truncate text-small text-ink-2">
                                    {selectedTrack.artist}
                                  </p>
                                </div>
                              </div>
                              <Button variant="secondary" size="sm" onClick={() => setSelectedTrack(null)}>
                                Change
                              </Button>
                            </div>
                            <iframe
                              title={`Spotify preview: ${selectedTrack.title}`}
                              src={`https://open.spotify.com/embed/track/${selectedTrack.id}?utm_source=generator`}
                              width="100%"
                              height="80"
                              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                              loading="lazy"
                              className="rounded-xl border-0"
                            />
                          </div>
                        )}

                        {spotifyMode === "search" ? (
                          <div className="space-y-3">
                            <form
                              onSubmit={handleSpotifySearch}
                              className="flex flex-col gap-2 sm:flex-row sm:items-end"
                            >
                              <Input
                                wrapperClassName="flex-1"
                                type="text"
                                value={spotifyQuery}
                                onChange={(e) => setSpotifyQuery(e.target.value)}
                                placeholder="Search song or artist on Spotify"
                                aria-label="Search Spotify song or artist"
                                leftIcon={<Search className="h-4 w-4" />}
                              />
                              <Button
                                type="button"
                                variant="secondary"
                                onClick={() => handleSpotifySearch()}
                                loading={spotifySearching}
                              >
                                Search
                              </Button>
                            </form>

                            {!spotifyApiReady && (
                              <Alert variant="warning">
                                Spotify search is not configured yet.{" "}
                                <button
                                  type="button"
                                  onClick={() => setSpotifyMode("link")}
                                  className="font-bold underline"
                                >
                                  Paste a song link instead
                                </button>
                                .
                              </Alert>
                            )}

                            {spotifySearchMsg && (
                              <p className="text-small text-ink-2">{spotifySearchMsg}</p>
                            )}

                            {spotifyResults.length > 0 && (
                              <div className="max-h-64 overflow-y-auto divide-y hairline-divider rounded-2xl bg-soft/40">
                                {spotifyResults.map((track) => {
                                  const isPicked = selectedTrack?.id === track.id;
                                  return (
                                    <button
                                      key={track.id}
                                      type="button"
                                      onClick={() => setSelectedTrack(track)}
                                      className={`flex w-full items-center justify-between gap-3 p-3 text-left transition ${
                                        isPicked ? "bg-soft" : "hover:bg-soft/60"
                                      }`}
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        {track.albumArt ? (
                                          <img
                                            src={track.albumArt}
                                            alt={track.title}
                                            className="h-10 w-10 shrink-0 rounded-lg object-cover"
                                          />
                                        ) : (
                                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-soft text-accent-text">
                                            <Music className="h-4 w-4" aria-hidden="true" />
                                          </div>
                                        )}
                                        <div className="min-w-0">
                                          <p className="truncate text-small font-bold text-ink">
                                            {track.title}
                                          </p>
                                          <p className="truncate text-small text-ink-2">
                                            {track.artist}
                                          </p>
                                        </div>
                                      </div>
                                      <Badge variant={isPicked ? "accent" : "neutral"}>
                                        {isPicked ? "Selected" : "Select"}
                                      </Badge>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                              <Input
                                wrapperClassName="flex-1"
                                type="url"
                                value={spotifyLinkInput}
                                onChange={(e) => setSpotifyLinkInput(e.target.value)}
                                placeholder="https://open.spotify.com/track/..."
                                aria-label="Spotify track URL"
                              />
                              <Button
                                type="button"
                                variant="secondary"
                                onClick={handleResolveSpotifyLink}
                                loading={resolvingLink}
                              >
                                Load song
                              </Button>
                            </div>
                            {spotifySearchMsg && (
                              <p className="text-small text-danger">{spotifySearchMsg}</p>
                            )}
                            <p className="text-small text-ink-2">
                              In Spotify, tap Share then Copy link and paste it here.{" "}
                              <a
                                href="https://open.spotify.com/search"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-accent-text underline"
                              >
                                Open Spotify
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            </p>
                          </div>
                        )}
                      </div>

                      {/* 2. Photo & Voice Note */}
                      <div className="space-y-3 border-t hairline-divider pt-6">
                        <h2 className="font-display text-subheading font-semibold text-ink">
                          Photo and voice note (optional)
                        </h2>
                        <SojMediaInputs
                          photoPath={sojPhotoPath}
                          photoPreviewUrl={sojPhotoPreview}
                          photoSizeInfo={sojPhotoSize}
                          audioPath={sojAudioPath}
                          audioPreviewUrl={sojAudioPreview}
                          audioSizeInfo={sojAudioSize}
                          onPhotoChange={({ path, previewUrl, sizeInfo }) => {
                            setSojPhotoPath(path);
                            setSojPhotoPreview(previewUrl);
                            setSojPhotoSize(sizeInfo);
                          }}
                          onAudioChange={({ path, previewUrl, sizeInfo }) => {
                            setSojAudioPath(path);
                            setSojAudioPreview(previewUrl);
                            setSojAudioSize(sizeInfo);
                          }}
                          onBusyChange={setSojMediaBusy}
                        />
                      </div>

                      {/* 3. Short Anonymous Note */}
                      <div className="border-t hairline-divider pt-6">
                        <Textarea
                          label="Short anonymous note (optional)"
                          labelRight={
                            <span className="text-small font-mono text-ink-2">
                              {sojNote.length}/250
                            </span>
                          }
                          rows={3}
                          maxLength={250}
                          value={sojNote}
                          onChange={(e) => setSojNote(e.target.value)}
                          placeholder="Write a warm, kind, or fun message."
                          hint="Add any combination of song, photo, voice note, or message (at least one). Our team reviews every note before it appears."
                        />
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t hairline-divider pt-6">
                <Button
                  variant="link"
                  onClick={() => setStep(3)}
                  leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                >
                  Recipient
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleConfirmOrder}
                  loading={submitting}
                  disabled={
                    !salesOpen ||
                    !swdConsent ||
                    (!isSelfGift &&
                      (!sojChoice ||
                        (sojChoice === "yes" &&
                          (sojMediaBusy ||
                            (!selectedTrack &&
                              !sojPhotoPath &&
                              !sojAudioPath &&
                              !sojNote.trim())))))
                  }
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Place order
                </Button>
              </div>
            </Card>
          )}

          {/* STEP 5: OTP Verification (teal) */}
          {step === 5 && placedOrder && (
            <Card padding="lg" className="max-w-lg text-center space-y-5">
              <ArtBlob variant="ribbon" />
              <h1 className="font-display text-heading font-semibold text-ink">
                Enter stall <em className="italic text-accent-text">OTP</em>
              </h1>
              <p className="text-body text-ink-2">
                Ask the admin at <strong className="text-ink">{placedOrder.mess}</strong>{" "}
                for the 6-digit OTP for order {placedOrder.order_code}.
              </p>

              <div className="flex justify-center">
                <Badge
                  variant={secondsLeft <= 120 ? "warning" : "soft"}
                  icon={<Clock className="h-4 w-4" aria-hidden="true" />}
                  className="tabular-nums py-1.5 px-4"
                >
                  Expires in {formatCountdown(secondsLeft)}
                </Badge>
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-4 pt-2">
                <Input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  aria-label="6-digit stall OTP"
                  className="text-center font-mono text-2xl tracking-[0.4em] font-bold py-3.5"
                  required
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  disabled={otpInput.length !== 6 || secondsLeft === 0}
                  className="w-full"
                >
                  Verify OTP
                </Button>
              </form>

              {mode === "demo" && (
                <p className="text-small text-ink-2">
                  In Demo Mode, open{" "}
                  <Link href="/admin/otp" target="_blank" className="underline text-accent-text font-semibold">
                    Admin OTP
                  </Link>{" "}
                  in a new tab to read this live code.
                </p>
              )}
            </Card>
          )}

          {/* STEP 6: Thank-you & Printable Receipt (rose) */}
          {step === 6 && placedOrder && (
            <div className="space-y-8">
              <Card padding="lg" className="no-print text-center space-y-4">
                <ArtBlob variant="gift" />
                <h1 className="font-display text-display font-semibold text-ink">
                  Thank <em className="italic text-accent-text">you</em>
                </h1>
                <p className="mx-auto max-w-[46ch] text-body text-ink-2">
                  {placedOrder.is_self_gift
                    ? `Your order is confirmed. Collect your craft right now at ${placedOrder.mess}.`
                    : "Your order is received and will be delivered shortly."}
                </p>
                {!placedOrder.is_self_gift && emailStatus && (
                  <p className="text-small text-ink-2">
                    {emailStatus === "queued"
                      ? "The recipient will be notified anonymously through emails and calls."
                      : emailStatus === "sent"
                      ? "An anonymous collection email has been sent to the recipient."
                      : "The recipient email will be handled by the stall admin."}
                  </p>
                )}
              </Card>

              <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl bg-white shadow-card print:rounded-none print:shadow-none">
                <ReceiptView order={placedOrder} showPrintButton />
              </div>

              <div className="no-print flex flex-wrap items-center justify-center gap-6 pt-2">
                <Button
                  variant="link"
                  onClick={() => {
                    setCart({});
                    setPlacedOrder(null);
                    setOtpInput("");
                    setRecipientName("");
                    setRecipientId("");
                    setRecipientPhone("");
                    setIsSelfGift(false);
                    setSwdConsent(false);
                    setSojChoice("");
                    setSelectedTrack(null);
                    setSpotifyQuery("");
                    setSpotifyResults([]);
                    setSpotifyLinkInput("");
                    setSojNote("");
                    if (sojPhotoPreview && sojPhotoPreview.startsWith("blob:")) {
                      URL.revokeObjectURL(sojPhotoPreview);
                    }
                    if (sojAudioPreview && sojAudioPreview.startsWith("blob:")) {
                      URL.revokeObjectURL(sojAudioPreview);
                    }
                    setSojPhotoPath("");
                    setSojPhotoPreview("");
                    setSojPhotoSize("");
                    setSojAudioPath("");
                    setSojAudioPreview("");
                    setSojAudioSize("");
                    setSojMediaBusy(false);
                    setStep(1);
                  }}
                >
                  Place another order
                </Button>
                <Link
                  href="/"
                  className={buttonClasses({ variant: "primary", size: "md" })}
                >
                  Back to home
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </PageBackground>
  );
}
