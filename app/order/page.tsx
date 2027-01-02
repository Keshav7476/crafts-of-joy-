"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  KeyRound,
  Link2,
  MessageSquare,
  Minus,
  Music,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  UserCheck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { JogwLoader, JogwSpinner } from "@/components/JogwLoader";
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
        setErrorMsg("Unable to load products. Please refresh.");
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
      setErrorMsg("Please enter your name.");
      return;
    }
    if (!isValidBitsEmail(buyerEmail)) {
      setErrorMsg(`Please sign in with an ${ALLOWED_DOMAIN} email.`);
      return;
    }
    const idCheck = validateBuyerIdMatchesEmail(buyerId, buyerEmail);
    if (!idCheck.valid) {
      setErrorMsg("Invalid ID.");
      return;
    }
    if (!isValidPhone(buyerPhone)) {
      setErrorMsg("Please enter a valid 10-digit phone number.");
      return;
    }
    if (!mess) {
      setErrorMsg("Please select a stall / mess.");
      return;
    }
    setStep(2);
  }

  function handleNextFromStep2() {
    setErrorMsg("");
    if (selectedItems.length === 0) {
      setErrorMsg("Please select at least one product to continue.");
      return;
    }
    if (!swdConsent) {
      setErrorMsg(
        "Please agree to the SWD account deduction consent before continuing."
      );
      return;
    }
    setStep(3);
  }

  function handleNextFromStep3() {
    setErrorMsg("");
    if (!isSelfGift) {
      if (!recipientName.trim()) {
        setErrorMsg("Please enter the recipient's name.");
        return;
      }
      const recCheck = deriveEmailFromId(recipientId);
      if (!recCheck.valid) {
        setErrorMsg("Invalid ID.");
        return;
      }
      if (!isValidPhone(recipientPhone)) {
        setErrorMsg("Please enter a valid recipient phone number.");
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
        setSpotifySearchMsg(`No Spotify tracks found for "${q}". Try another search or paste a Spotify song link.`);
      }
    } catch {
      setSpotifySearchMsg("Could not search Spotify right now. Try pasting a Spotify song link.");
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
        setSpotifySearchMsg(data.error || "Invalid Spotify track link.");
        return;
      }
      setSelectedTrack(data.track as SpotifyTrackSummary);
      setSpotifyLinkInput("");
    } catch {
      setSpotifySearchMsg("Could not load that Spotify link. Please check it and try again.");
    } finally {
      setResolvingLink(false);
    }
  }

  async function handleConfirmOrder() {
    setErrorMsg("");
    if (selectedItems.length === 0) {
      setErrorMsg("Please select at least one product to continue.");
      return;
    }
    if (!swdConsent) {
      setErrorMsg(
        "Please agree to the SWD account deduction consent before placing your order."
      );
      return;
    }
    if (!isSelfGift) {
      if (!recipientName.trim()) {
        setErrorMsg("Please enter the recipient's name.");
        return;
      }
      const recCheck = deriveEmailFromId(recipientId);
      if (!recCheck.valid) {
        setErrorMsg("Invalid ID.");
        return;
      }
      if (!isValidPhone(recipientPhone)) {
        setErrorMsg("Please enter a valid recipient phone number.");
        return;
      }
      if (!sojChoice) {
        setErrorMsg("Please choose whether you want to send a Scan of Joy (SoJ) or skip it.");
        return;
      }
      if (sojChoice === "yes" && sojMediaBusy) {
        setErrorMsg(
          "Please finish recording or wait for your photo/voice upload to finish."
        );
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
          "Please add at least one item for your Scan of Joy: a Spotify song, photo, voice note, or short message."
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
        setErrorMsg(data.error || "Could not place order.");
        return;
      }
      setPlacedOrder(data.order as SafeOrder);
      setStep(5);
    } catch {
      setErrorMsg("Network error while placing order.");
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
        setErrorMsg(data.error || "Invalid OTP.");
        return;
      }
      setPlacedOrder(data.order as SafeOrder);
      setEmailStatus(data.emailStatus || "");
      setStep(6);
    } catch {
      setErrorMsg("Network error while verifying OTP.");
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
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-8">
          <JogwLoader label="Loading Crafts of Joy stall catalog..." />
        </div>
      </div>
    );
  }

  if (!buyerEmail) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md rounded-2xl border border-earth-200 bg-white p-8 text-center shadow-sm">
            <h1 className="font-display text-2xl font-bold text-earth-900">
              Sign in required
            </h1>
            <p className="mt-2 text-sm text-earth-600">
              Please sign in with your {ALLOWED_DOMAIN} account on the home page
              before placing an order.
            </p>
            <Link href="/" className="btn-primary mt-6 inline-flex">
              <ArrowLeft className="h-4 w-4" />
              Go to Home Page
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {/* Progress Stepper */}
        <div className="no-print mb-8">
          <div className="flex items-center justify-between">
            {STEP_LABELS.map((label, idx) => {
              const num = (idx + 1) as Step;
              const isActive = step === num;
              const isDone = step > num;
              return (
                <div key={label} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                        isDone
                          ? "bg-emerald-600 text-white"
                          : isActive
                          ? "bg-terracotta-600 text-white ring-4 ring-terracotta-100"
                          : "bg-earth-100 text-earth-600"
                      }`}
                    >
                      {isDone ? <CheckCircle2 className="h-4 w-4" /> : num}
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        isActive ? "text-terracotta-700 font-semibold" : "text-earth-600"
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                  {idx < STEP_LABELS.length - 1 && (
                    <div
                      className={`mx-2 h-0.5 flex-1 -mt-5 ${
                        step > num ? "bg-emerald-500" : "bg-earth-200"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Closed Sales Banner */}
        {!salesOpen && step < 5 && (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-amber-900">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="text-sm font-semibold">Sales are currently closed</p>
              <p className="text-xs mt-0.5">
                Orders can only be placed during stall hours when the admin opens
                sales. Please check back at the stall!
              </p>
            </div>
          </div>
        )}

        {/* Mode Notice */}
        {mode === "demo" && step === 1 && (
          <div className="no-print mb-5 rounded-xl border border-terracotta-200 bg-terracotta-50/70 px-4 py-2.5 text-xs text-terracotta-800">
            <strong>Demo Mode:</strong> Running with local sample stock (Supabase
            keys not configured yet). Test OTPs appear live on the{" "}
            <Link href="/admin/otp" className="underline font-semibold" target="_blank">
              Admin OTP page
            </Link>{" "}
            (default login: <code>admin</code> / <code>coj2026admin</code>).
          </div>
        )}

        {errorMsg && (
          <div className="no-print mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* STEP 1: Buyer Details */}
        {step === 1 && (
          <div className="rounded-2xl border border-earth-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-2.5 mb-6">
              <UserCheck className="h-5 w-5 text-terracotta-600" />
              <h1 className="font-display text-2xl font-bold text-earth-900">
                Buyer Details
              </h1>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Full Name
                </label>
                <input
                  type="text"
                  className="input-field bg-earth-100/60 cursor-not-allowed text-earth-700"
                  value={buyerName}
                  readOnly
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Logged-in Email ({ALLOWED_DOMAIN})
                </label>
                <input
                  type="email"
                  className="input-field bg-earth-100/60 cursor-not-allowed text-earth-700"
                  value={buyerEmail}
                  readOnly
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Student ID
                </label>
                <input
                  type="text"
                  className="input-field uppercase font-mono"
                  value={buyerId}
                  onChange={(e) => setBuyerId(e.target.value)}
                  placeholder="e.g. 2025B7PS1103G"
                />
                {buyerIdCheck && (
                  <p
                    className={`mt-1 text-xs font-medium ${
                      buyerIdCheck.valid ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {buyerIdCheck.valid
                      ? `Verified match: ${buyerIdCheck.email}`
                      : "Invalid ID."}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Phone Number
                </label>
                <input
                  type="tel"
                  className="input-field"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                />
              </div>
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-xs font-semibold text-earth-700">
                Select Stall / Mess Where You Are Standing
              </label>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {MESSES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMess(m);
                      setCart({}); // reset cart when switching stall stock
                    }}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 sm:p-3.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                      mess === m
                        ? "border-terracotta-600 bg-terracotta-50 text-terracotta-800 ring-2 ring-terracotta-500/20"
                        : "border-earth-200 bg-white text-earth-700 hover:bg-earth-100/60"
                    }`}
                  >
                    <Store className="h-4 w-4 shrink-0" />
                    <span>{m}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between gap-2.5 sm:gap-3">
              <Link
                href="/"
                className="btn-secondary h-11 shrink-0 whitespace-nowrap px-3.5 sm:px-5"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Back
              </Link>
              <button
                type="button"
                onClick={handleNextFromStep1}
                disabled={!salesOpen}
                className="btn-primary h-11 flex-1 sm:flex-initial whitespace-nowrap px-3.5 text-[13px] sm:text-sm sm:px-6"
              >
                Select Products
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Select Products */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-earth-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                <div>
                  <div className="flex items-center gap-2.5">
                    <ShoppingBag className="h-5 w-5 text-terracotta-600" />
                    <h1 className="font-display text-2xl font-bold text-earth-900">
                      Select Products
                    </h1>
                  </div>
                  <p className="text-sm text-earth-600 mt-1">
                    Choose the handmade gifts you&apos;d like to send.
                  </p>
                </div>
                <div className="rounded-xl bg-terracotta-50 border border-terracotta-200 px-4 py-2 text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-700">
                    Live Subtotal
                  </p>
                  <p className="font-display text-xl font-bold text-terracotta-800">
                    {formatINR(subtotal)}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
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
                    <div
                      key={product.id}
                      className={`rounded-2xl border p-5 transition flex flex-col justify-between ${
                        outOfStock
                          ? "border-earth-200 bg-earth-100/70 opacity-60 grayscale"
                          : qty > 0
                          ? "border-terracotta-500 bg-terracotta-50/30 shadow-sm"
                          : "border-earth-200 bg-white"
                      }`}
                    >
                      <div>
                        {outOfStock && (
                          <div className="mb-2 flex justify-end">
                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                              Out of Stock
                            </span>
                          </div>
                        )}
                        <h3 className="font-display text-lg font-bold text-earth-900">
                          {product.name}
                        </h3>
                        <p className="mt-2 text-xs text-earth-600 leading-relaxed">
                          {product.description}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-earth-100 flex items-center justify-between">
                        <span className="font-display text-lg font-bold text-earth-900">
                          {formatINR(product.price)}
                        </span>

                        {outOfStock ? (
                          <span className="text-xs font-semibold text-earth-600">
                            Unavailable
                          </span>
                        ) : (
                          <div className="flex items-center gap-2 rounded-full border border-earth-200 bg-white p-1">
                            <button
                              type="button"
                              onClick={() => updateQty(product.id, -1, available)}
                              disabled={qty === 0}
                              className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-earth-100 disabled:opacity-30 transition"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-sm font-bold">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(product.id, 1, available)}
                              disabled={qty >= available}
                              className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-earth-100 disabled:opacity-30 transition"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <label className="mt-6 flex items-start gap-3 rounded-xl border border-earth-200 bg-cream p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={swdConsent}
                  onChange={(e) => setSwdConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-terracotta-400 text-terracotta-600 focus:ring-terracotta-500"
                />
                <span className="text-sm text-earth-800">
                  The amount will be deducted from SWD account. I give my
                  consent to deduct <strong>{formatINR(subtotal)}</strong> from
                  my SWD account.
                </span>
              </label>

              <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-secondary h-11 w-full sm:w-auto whitespace-nowrap px-5"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                  Buyer Details
                </button>
                <button
                  type="button"
                  onClick={handleNextFromStep2}
                  disabled={selectedItems.length === 0 || !swdConsent}
                  className="btn-primary h-11 w-full sm:w-auto whitespace-nowrap px-5"
                >
                  Recipient Details ({formatINR(subtotal)})
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Recipient Details */}
        {step === 3 && (
          <div className="rounded-2xl border border-earth-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-2.5 mb-1">
              <Gift className="h-5 w-5 text-terracotta-600" />
              <h1 className="font-display text-2xl font-bold text-earth-900">
                Recipient Details
              </h1>
            </div>
            <p className="text-sm text-earth-600 mb-6">
              Your Crafts of Joy is anonymous.
            </p>

            <label className="mb-6 flex items-center gap-3 rounded-xl border border-terracotta-200 bg-terracotta-50/50 p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={isSelfGift}
                onChange={(e) => setIsSelfGift(e.target.checked)}
                className="h-4 w-4 rounded border-terracotta-400 text-terracotta-600 focus:ring-terracotta-500"
              />
              <span className="text-sm font-semibold text-earth-900">
                Gift to myself
              </span>
            </label>

            {!isSelfGift && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-earth-700">
                    Recipient Name
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Meera Nair"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-earth-700">
                    Recipient Student ID
                  </label>
                  <input
                    type="text"
                    className="input-field uppercase font-mono"
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    placeholder="e.g. 2025H1030131G"
                  />
                  {recipientIdCheck && !recipientIdCheck.valid && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      Invalid ID.
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-earth-700">
                    Recipient Hostel
                  </label>
                  <select
                    className="input-field"
                    value={recipientHostel}
                    onChange={(e) => setRecipientHostel(e.target.value)}
                  >
                    {HOSTELS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-earth-700">
                    Recipient Phone Number
                  </label>
                  <input
                    type="tel"
                    className="input-field"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="e.g. 9876543211"
                  />
                </div>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-secondary h-11 shrink-0 whitespace-nowrap px-3.5 sm:px-5"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Products
              </button>
              <button
                type="button"
                onClick={handleNextFromStep3}
                className="btn-primary h-11 flex-1 sm:flex-initial whitespace-nowrap px-3.5 text-[13px] sm:text-sm sm:px-6"
              >
                Scan of Joy (SoJ)
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Scan of Joy (SoJ) */}
        {step === 4 && (
          <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm sm:p-8 space-y-5">
            {/* Clean header + single concise explanation (no bulky duplicate callout box) */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-5 w-5 text-terracotta-600 shrink-0" />
                <h1 className="font-display text-2xl font-bold text-earth-900">
                  Scan of Joy (SoJ)
                </h1>
              </div>
              <div className="rounded-xl border border-saffron-200/80 bg-saffron-50/60 px-4 py-3 text-xs sm:text-sm text-earth-800 space-y-1">
                <p className="font-semibold text-earth-900">
                  What is Scan of Joy (SoJ)?
                </p>
                <p className="leading-relaxed">
                  Want to make your gift unforgettable? Attach any combination of
                  a <strong>Spotify song</strong>, a <strong>photo</strong>, a{" "}
                  <strong>voice note</strong>, and a{" "}
                  <strong>short anonymous note</strong>. Your gift will carry a
                  QR code , when your recipient scans it and signs in with their
                  BITS email, they&apos;ll unlock your surprise (your identity
                  always stays <strong>100% anonymous!</strong>).
                </p>
              </div>
            </div>

            {isSelfGift ? (
              <div className="rounded-xl border border-earth-200 bg-cream px-4 py-3.5 text-sm text-earth-700">
                You selected <strong>Gift to myself</strong>, so Scan of Joy is
                skipped. Continue below to generate your stall OTP.
              </div>
            ) : (
              <>
                {/* Clean Yes / No Toggle Cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setSojChoice("yes")}
                    className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition ${
                      sojChoice === "yes"
                        ? "border-terracotta-600 bg-terracotta-50/70 ring-2 ring-terracotta-600/15"
                        : "border-earth-200 bg-white hover:bg-cream/70"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        sojChoice === "yes"
                          ? "bg-terracotta-600 text-white"
                          : "bg-earth-100 text-earth-600"
                      }`}
                    >
                      <Music className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-earth-900 leading-tight">
                        Add SoJ
                      </p>
                      <p className="mt-0.5 text-[11px] sm:text-xs text-earth-600 leading-snug">
                        Song, photo, voice or note
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSojChoice("no")}
                    className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition ${
                      sojChoice === "no"
                        ? "border-terracotta-600 bg-terracotta-50/70 ring-2 ring-terracotta-600/15"
                        : "border-earth-200 bg-white hover:bg-cream/70"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        sojChoice === "no"
                          ? "bg-terracotta-600 text-white"
                          : "bg-earth-100 text-earth-600"
                      }`}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-earth-900 leading-tight">
                        Skip SoJ
                      </p>
                      <p className="mt-0.5 text-[11px] sm:text-xs text-earth-600 leading-snug">
                        Gift only, no extras
                      </p>
                    </div>
                  </button>
                </div>

                {/* Clean distinct single-level slots for each option */}
                {sojChoice === "yes" && (
                  <div className="space-y-3.5 border-t border-earth-200/80 pt-5">
                    {/* Slot 1: Spotify Song */}
                    <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/30 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-sm font-semibold text-earth-900">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <Music className="h-3.5 w-3.5" />
                          </span>
                          <span>
                            Spotify Song{" "}
                            <span className="font-normal text-xs text-earth-600">
                              (optional)
                            </span>
                          </span>
                        </label>
                        <div className="inline-flex rounded-full border border-earth-200 bg-white p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setSpotifyMode("search");
                              setSpotifySearchMsg("");
                            }}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                              spotifyMode === "search"
                                ? "bg-white text-terracotta-700 shadow-sm"
                                : "text-earth-600 hover:text-earth-900"
                            }`}
                          >
                            <Search className="h-3 w-3" />
                            Search
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSpotifyMode("link");
                              setSpotifySearchMsg("");
                            }}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                              spotifyMode === "link"
                                ? "bg-white text-terracotta-700 shadow-sm"
                                : "text-earth-600 hover:text-earth-900"
                            }`}
                          >
                            <Link2 className="h-3 w-3" />
                            Paste Link
                          </button>
                        </div>
                      </div>

                      {selectedTrack ? (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {selectedTrack.albumArt ? (
                                <img
                                  src={selectedTrack.albumArt}
                                  alt={selectedTrack.title}
                                  className="h-10 w-10 shrink-0 rounded-lg object-cover border border-emerald-200"
                                />
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                                  <Music className="h-4 w-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-earth-900">
                                  {selectedTrack.title}
                                </p>
                                <p className="truncate text-xs text-earth-700">
                                  {selectedTrack.artist}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedTrack(null)}
                              className="shrink-0 rounded-full border border-earth-200 bg-white px-3 py-1 text-xs font-semibold text-earth-700 hover:bg-earth-100"
                            >
                              Change
                            </button>
                          </div>
                          <iframe
                            title={`Spotify preview: ${selectedTrack.title}`}
                            src={`https://open.spotify.com/embed/track/${selectedTrack.id}?utm_source=generator`}
                            width="100%"
                            height="80"
                            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                            loading="lazy"
                            className="rounded-lg border-0"
                          />
                        </div>
                      ) : spotifyMode === "search" ? (
                        <div className="space-y-2.5">
                          <form
                            onSubmit={handleSpotifySearch}
                            className="flex flex-col gap-2 sm:flex-row"
                          >
                            <div className="relative flex-1">
                              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600" />
                              <input
                                type="text"
                                value={spotifyQuery}
                                onChange={(e) => setSpotifyQuery(e.target.value)}
                                placeholder="Search song or artist..."
                                className="input-field pl-10"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSpotifySearch()}
                              disabled={spotifySearching}
                              className="btn-secondary shrink-0 h-[42px] px-5"
                            >
                              {spotifySearching ? (
                                <>
                                  <JogwSpinner size="xs" />
                                  Searching...
                                </>
                              ) : (
                                "Search"
                              )}
                            </button>
                          </form>

                          {!spotifyApiReady && (
                            <p className="text-xs text-amber-800">
                              Search unavailable right now.{" "}
                              <button
                                type="button"
                                onClick={() => setSpotifyMode("link")}
                                className="font-semibold underline"
                              >
                                Paste a Spotify link
                              </button>
                            </p>
                          )}

                          {spotifySearchMsg && (
                            <p className="text-xs text-earth-600">
                              {spotifySearchMsg}
                            </p>
                          )}

                          {spotifyResults.length > 0 && (
                            <div className="max-h-60 overflow-y-auto divide-y divide-earth-100 rounded-xl border border-earth-200 bg-cream/30">
                              {spotifyResults.map((track) => {
                                return (
                                  <button
                                    key={track.id}
                                    type="button"
                                    onClick={() => setSelectedTrack(track)}
                                    className="flex w-full items-center justify-between gap-3 p-2.5 text-left transition hover:bg-white"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      {track.albumArt ? (
                                        <img
                                          src={track.albumArt}
                                          alt={track.title}
                                          className="h-9 w-9 shrink-0 rounded-md object-cover"
                                        />
                                      ) : (
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-earth-100 text-earth-600">
                                          <Music className="h-4 w-4" />
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-earth-900">
                                          {track.title}
                                        </p>
                                        <p className="truncate text-xs text-earth-600">
                                          {track.artist}
                                        </p>
                                      </div>
                                    </div>
                                    <span className="shrink-0 rounded-full border border-earth-200 bg-white px-3 py-1 text-xs font-semibold text-earth-800">
                                      Select
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              type="url"
                              value={spotifyLinkInput}
                              onChange={(e) =>
                                setSpotifyLinkInput(e.target.value)
                              }
                              placeholder="https://open.spotify.com/track/..."
                              className="input-field flex-1"
                            />
                            <button
                              type="button"
                              onClick={handleResolveSpotifyLink}
                              disabled={resolvingLink}
                              className="btn-secondary shrink-0 h-[42px] px-5"
                            >
                              {resolvingLink ? (
                                <>
                                  <JogwSpinner size="xs" />
                                  Loading...
                                </>
                              ) : (
                                "Load Song"
                              )}
                            </button>
                          </div>
                          {spotifySearchMsg && (
                            <p className="text-xs text-red-600">
                              {spotifySearchMsg}
                            </p>
                          )}
                          <p className="text-[11px] text-earth-600">
                            Share → Copy link in Spotify.{" "}
                            <a
                              href="https://open.spotify.com/search"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 font-semibold text-terracotta-700 underline ml-0.5"
                            >
                              Open Spotify
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Slots 2 & 3: Photo & Voice Note */}
                    <div>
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

                    {/* Slot 4: Anonymous Note */}
                    <div className="rounded-2xl border border-earth-200 bg-cream/55 p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-sm font-semibold text-earth-900">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-earth-200/80 text-earth-800">
                            <MessageSquare className="h-3.5 w-3.5" />
                          </span>
                          <span>
                            Anonymous Note{" "}
                            <span className="font-normal text-xs text-earth-600">
                              (optional)
                            </span>
                          </span>
                        </label>
                        <span className="text-[11px] font-mono text-earth-600">
                          {sojNote.length}/250
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        maxLength={250}
                        value={sojNote}
                        onChange={(e) => setSojNote(e.target.value)}
                        placeholder="Write a kind or fun note..."
                        className="input-field resize-none bg-white"
                      />
                    </div>

                    {!selectedTrack &&
                      !sojPhotoPath &&
                      !sojAudioPath &&
                      !sojNote.trim() && (
                        <p className="text-[11px] text-earth-600 px-1">
                          Add at least one slot (song, photo, voice note, or
                          note).
                        </p>
                      )}
                  </div>
                )}
              </>
            )}

            <div className="pt-4 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between border-t border-earth-100">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="btn-secondary h-11 w-full sm:w-auto whitespace-nowrap px-5"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Recipient
              </button>
              <button
                type="button"
                onClick={handleConfirmOrder}
                disabled={
                  submitting ||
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
                className="btn-primary h-11 w-full sm:w-auto whitespace-nowrap px-6"
              >
                {submitting ? (
                  <>
                    <JogwSpinner size="xs" />
                    Placing Order...
                  </>
                ) : (
                  <>
                    Confirm and Place Order
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: OTP Verification */}
        {step === 5 && placedOrder && (
          <div className="mx-auto max-w-md rounded-2xl border border-earth-200 bg-white p-6 shadow-sm sm:p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-terracotta-50 text-terracotta-600">
              <KeyRound className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-bold text-earth-900">
              Enter Stall OTP
            </h1>
            <p className="mt-2 text-sm text-earth-600">
              Ask the admin at <strong>{placedOrder.mess}</strong> for the
              6-digit OTP for order{" "}
              <span className="font-mono font-bold text-terracotta-700">
                {placedOrder.order_code}
              </span>
              .
            </p>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
              <Clock className="h-3.5 w-3.5" />
              Expires in {formatCountdown(secondsLeft)}
            </div>

            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                placeholder="• • • • • •"
                className="input-field text-center font-mono text-2xl tracking-[0.4em] font-bold py-3"
                required
              />
              <button
                type="submit"
                disabled={submitting || otpInput.length !== 6 || secondsLeft === 0}
                className="btn-primary w-full py-3"
              >
                {submitting ? (
                  <>
                    <JogwSpinner size="xs" />
                    Verifying...
                  </>
                ) : (
                  "Verify OTP & Confirm Order"
                )}
              </button>
            </form>

            {mode === "demo" && (
              <p className="mt-4 text-[11px] text-earth-600">
                Demo tip: Open{" "}
                <Link
                  href="/admin/otp"
                  target="_blank"
                  className="underline font-semibold text-terracotta-700"
                >
                  /admin/otp
                </Link>{" "}
                in a new tab to read this order&apos;s live OTP.
              </p>
            )}
          </div>
        )}

        {/* STEP 6: Thank-you & Printable Receipt */}
        {step === 6 && placedOrder && (
          <div className="space-y-6">
            <div className="no-print text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="font-display text-3xl font-bold text-earth-900">
                Thank You!
              </h1>
              <p className="mt-2 text-sm text-earth-700 max-w-md mx-auto">
                {placedOrder.is_self_gift
                  ? `Your order is confirmed! Please collect your craft right now at ${placedOrder.mess}.`
                  : "Your order is received and will be delivered shortly."}
              </p>
              {!placedOrder.is_self_gift && emailStatus && (
                <p className="mt-1.5 text-xs text-earth-600">
                  {emailStatus === "queued"
                    ? "The recipient will be notified anonymously through emails and calls."
                    : emailStatus === "sent"
                    ? "An anonymous collection email has been sent to the recipient."
                    : "The recipient email will be handled by the stall admin."}
                </p>
              )}
            </div>

            <ReceiptView order={placedOrder} showPrintButton />

            <div className="no-print flex justify-center gap-3 pt-2">
              <button
                type="button"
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
                className="btn-secondary"
              >
                Place Another Order
              </button>
              <Link href="/" className="btn-primary">
                Back to Home
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
