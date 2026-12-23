"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  UserCheck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ReceiptView } from "@/components/ReceiptView";
import {
  Alert,
  Badge,
  Button,
  Footer,
  GlassPanel,
  IconButton,
  Input,
  PageBackground,
  Select,
  Stepper,
} from "@/components/ui";
import {
  FloatingBalloons,
  GiftTagArt,
  KeyArt,
  WrappedGiftArt,
} from "@/components/artwork";
import {
  ALLOWED_DOMAIN,
  HOSTELS,
  MESSES,
  formatINR,
  getMessFromHostel,
} from "@/lib/constants";
import {
  deriveEmailFromId,
  isValidBitsEmail,
  isValidPhone,
  validateBuyerIdMatchesEmail,
} from "@/lib/id-validator";
import { MessName, Order, ProductWithStock } from "@/lib/types";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase";

type Step = 1 | 2 | 3 | 4 | 5 | 6;

const STEP_LABELS = [
  "Buyer",
  "Products",
  "Recipient",
  "Review",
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
  const [mess, setMess] = useState<MessName>("D Mess");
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
    setStep(2);
  }

  function handleNextFromStep2() {
    setErrorMsg("");
    if (selectedItems.length === 0) {
      setErrorMsg("Please select at least one product to continue.");
      return;
    }
    setStep(3);
  }

  function handleNextFromStep3() {
    setErrorMsg("");
    if (isSelfGift) {
      setStep(4);
      return;
    }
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
    setStep(4);
  }

  async function handleConfirmOrder() {
    setErrorMsg("");
    if (!swdConsent) {
      setErrorMsg("Please agree to the SWD account deduction consent before placing your order.");
      return;
    }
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
      <PageBackground variant="festive">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-8 gap-3">
          <GiftTagArt className="h-12 w-12" />
          <p className="text-sm text-wood-700">
            Loading Crafts of Joy stall catalog...
          </p>
        </div>
      </PageBackground>
    );
  }

  if (!buyerEmail) {
    return (
      <PageBackground variant="sakura">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <GlassPanel tone="form" className="w-full max-w-md p-8 text-center">
            <div className="mx-auto mb-4 flex justify-center">
              <GiftTagArt className="h-12 w-12" />
            </div>
            <h1 className="font-display text-3xl text-wood-900">
              Sign in required
            </h1>
            <p className="mt-2 text-sm text-wood-700">
              Please sign in with your {ALLOWED_DOMAIN} account on the home page
              before placing an order.
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full bg-sakura-600 px-6 py-2.5 text-sm font-medium text-white shadow-soft hover:bg-sakura-700 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sakura-600 focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Go to Home Page
              </Link>
            </div>
          </GlassPanel>
        </main>
        <Footer />
      </PageBackground>
    );
  }

  return (
    <PageBackground variant="festive">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Stepper steps={STEP_LABELS} currentStep={step} />

        {/* Closed Sales Banner */}
        {!salesOpen && step < 5 && (
          <div className="mb-6">
            <Alert variant="warning" title="Sales are currently closed">
              Orders can only be placed during stall hours when the admin opens
              sales. Please check back at the stall!
            </Alert>
          </div>
        )}

        {/* Mode Notice */}
        {mode === "demo" && step === 1 && (
          <div className="no-print mb-5">
            <Alert variant="info">
              <strong>Demo Mode:</strong> Running with local sample stock (Supabase
              keys not configured yet). Test OTPs appear live on the{" "}
              <Link href="/admin/otp" className="underline font-medium text-sakura-600" target="_blank">
                Admin OTP page
              </Link>
              .
            </Alert>
          </div>
        )}

        {errorMsg && (
          <div className="no-print mb-5">
            <Alert variant="danger">{errorMsg}</Alert>
          </div>
        )}

        {/* STEP 1: Buyer Details */}
        {step === 1 && (
          <GlassPanel tone="form" className="p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-6">
              <UserCheck className="h-5 w-5 text-sakura-600" aria-hidden="true" />
              <h1 className="font-display text-3xl text-wood-900">
                Buyer Details
              </h1>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={buyerName}
                readOnly
              />
              <Input
                label={`Logged-in Email (${ALLOWED_DOMAIN})`}
                type="email"
                value={buyerEmail}
                readOnly
              />
              <Input
                label="Student ID"
                className="uppercase font-mono"
                value={buyerId}
                onChange={(e) => setBuyerId(e.target.value)}
                placeholder="e.g. 2025B7PS1103G"
                error={buyerIdCheck && !buyerIdCheck.valid ? "Invalid ID." : undefined}
                hint={
                  buyerIdCheck?.valid
                    ? `Verified match: ${buyerIdCheck.email}`
                    : undefined
                }
              />
              <Input
                label="Phone Number"
                type="tel"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="e.g. 9876543210"
              />
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-xs font-medium text-wood-700">
                Select Stall / Mess Where You Are Standing
              </label>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {MESSES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMess(m);
                      setCart({});
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sakura-600 ${
                      mess === m
                        ? "border-sakura-600 bg-sakura-200/45 text-wood-900 shadow-soft"
                        : "border-wood-200 bg-white text-wood-700 hover:bg-wood-100"
                    }`}
                  >
                    <Store
                      className={`h-4 w-4 ${
                        mess === m ? "text-sakura-600" : "text-wood-700"
                      }`}
                      aria-hidden="true"
                    />
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-between items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full border border-wood-200 bg-cream px-5 py-2.5 text-sm font-medium text-wood-900 hover:bg-wood-100 transition"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </Link>
              <Button
                onClick={handleNextFromStep1}
                disabled={!salesOpen}
              >
                Select Products
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </GlassPanel>
        )}

        {/* STEP 2: Select Products */}
        {step === 2 && (
          <GlassPanel tone="form" className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="h-5 w-5 text-sakura-600" aria-hidden="true" />
                  <h1 className="font-display text-3xl text-wood-900">
                    Select Products
                  </h1>
                </div>
                <p className="text-sm text-wood-700 mt-1">
                  Showing live stock available at <strong>{mess}</strong>.
                </p>
              </div>
              <div className="rounded-2xl bg-lavender-100 border border-lavender-300 px-4 py-2 text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-wood-700">
                  Live Subtotal
                </p>
                <p className="font-display text-2xl text-wood-900">
                  {formatINR(subtotal)}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {products.map((product) => {
                const available = product.stock[mess].available;
                const qty = cart[product.id] || 0;
                const outOfStock = available <= 0;
                const lowStock =
                  available > 0 && available <= product.low_stock_threshold;

                return (
                  <div
                    key={product.id}
                    className={`rounded-3xl border p-5 transition flex flex-col justify-between ${
                      outOfStock
                        ? "border-wood-200 bg-wood-100/70 opacity-65"
                        : qty > 0
                        ? "border-sakura-600 bg-white shadow-soft"
                        : "border-wood-200 bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Badge variant="neutral" className="font-mono text-[11px] px-2.5">
                          {product.id}
                        </Badge>
                        {outOfStock ? (
                          <Badge variant="danger">Out of Stock</Badge>
                        ) : lowStock ? (
                          <Badge variant="warning">Only {available} left</Badge>
                        ) : (
                          <Badge variant="success">{available} in stock</Badge>
                        )}
                      </div>
                      <h3 className="mt-3 font-display text-2xl text-wood-900">
                        {product.name}
                      </h3>
                      <p className="text-xs font-medium text-sakura-600 mt-0.5">
                        {product.artisan_group}
                      </p>
                      <p className="mt-2 text-xs text-wood-700 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-wood-200/70 flex items-center justify-between">
                      <span className="font-display text-2xl text-wood-900">
                        {formatINR(product.price)}
                      </span>

                      {outOfStock ? (
                        <span className="text-xs font-medium text-wood-700">
                          Unavailable
                        </span>
                      ) : (
                        <div className="flex items-center gap-2 rounded-full border border-wood-200 bg-cream p-1">
                          <IconButton
                            aria-label={`Decrease quantity of ${product.name}`}
                            onClick={() => updateQty(product.id, -1, available)}
                            disabled={qty === 0}
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </IconButton>
                          <span className="w-6 text-center text-sm font-semibold text-wood-900">
                            {qty}
                          </span>
                          <IconButton
                            aria-label={`Increase quantity of ${product.name}`}
                            onClick={() => updateQty(product.id, 1, available)}
                            disabled={qty >= available}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </IconButton>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <Button variant="secondary" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Buyer Details
              </Button>
              <Button
                onClick={handleNextFromStep2}
                disabled={selectedItems.length === 0}
              >
                Recipient Details ({formatINR(subtotal)})
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </GlassPanel>
        )}

        {/* STEP 3: Recipient Details */}
        {step === 3 && (
          <>
            <FloatingBalloons className="mb-3" />
            <GlassPanel tone="form" className="p-6 sm:p-8">
              <div className="flex items-center gap-2.5 mb-1">
                <Gift className="h-5 w-5 text-sakura-600" aria-hidden="true" />
                <h1 className="font-display text-3xl text-wood-900">
                  Recipient Details
                </h1>
              </div>
              <p className="text-sm text-wood-700 mb-6">
                Your Crafts of Joy is anonymous.
              </p>

              <label className="mb-6 flex items-center gap-3 rounded-2xl border border-sakura-200 bg-lavender-100/55 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSelfGift}
                  onChange={(e) => setIsSelfGift(e.target.checked)}
                  className="h-4 w-4 rounded border-wood-200 text-sakura-600 focus:ring-sakura-600"
                />
                <span className="text-sm font-medium text-wood-900">
                  Gift to myself
                </span>
              </label>

              {!isSelfGift && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input
                    label="Recipient Name"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Meera Nair"
                  />
                  <Input
                    label="Recipient Student ID"
                    className="uppercase font-mono"
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    placeholder="e.g. 2025H1030131G"
                    error={
                      recipientIdCheck && !recipientIdCheck.valid
                        ? "Invalid ID."
                        : undefined
                    }
                  />
                  <Select
                    label="Recipient Hostel"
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
                    label="Recipient Phone Number"
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="e.g. 9876543211"
                  />
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <Button variant="secondary" onClick={() => setStep(2)}>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Products
                </Button>
                <Button onClick={handleNextFromStep3}>
                  Review Order
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </GlassPanel>
          </>
        )}

        {/* STEP 4: Review Order */}
        {step === 4 && (
          <GlassPanel tone="form" className="p-6 sm:p-8">
            <h1 className="font-display text-3xl text-wood-900">
              Review Order
            </h1>
            <p className="text-sm text-wood-700 mt-1 mb-6">
              Double-check every detail before generating your stall OTP.
            </p>

            <div className="grid gap-4 sm:grid-cols-2 mb-6">
              <div className="rounded-2xl bg-white p-4 border border-wood-200">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-wood-700">
                  Buyer Details
                </p>
                <p className="mt-1.5 font-medium text-wood-900">{buyerName}</p>
                <p className="text-xs text-wood-700 font-mono">
                  {buyerId.toUpperCase()}
                </p>
                <p className="text-xs text-wood-700">{buyerEmail}</p>
                <p className="text-xs text-wood-700">{buyerPhone}</p>
                <Badge variant="sakura" className="mt-2.5">
                  Stall: {mess}
                </Badge>
              </div>

              <div className="rounded-2xl bg-white p-4 border border-wood-200">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-wood-700">
                  Recipient Details
                </p>
                {isSelfGift ? (
                  <p className="mt-2 text-sm font-medium text-success">
                    Gift to myself — collect now at {mess}
                  </p>
                ) : (
                  <>
                    <p className="mt-1.5 font-medium text-wood-900">
                      {recipientName}
                    </p>
                    <p className="text-xs text-wood-700 font-mono">
                      {recipientId.toUpperCase()}
                    </p>
                    <p className="text-xs text-wood-700">
                      {recipientIdCheck?.email}
                    </p>
                    <p className="text-xs text-wood-700">
                      Hostel: {recipientHostel} · {recipientPhone}
                    </p>
                    <Badge variant="lavender" className="mt-2.5">
                      Pickup Stall: {getMessFromHostel(recipientHostel, mess)}
                    </Badge>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-wood-200 bg-white overflow-hidden mb-6">
              <div className="bg-wood-100 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-wood-700">
                Selected Items
              </div>
              <div className="divide-y divide-wood-200/70">
                {selectedItems.map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-wood-900">{item.name}</p>
                      <p className="text-xs text-wood-700">
                        {formatINR(item.price)} × {item.quantity}
                      </p>
                    </div>
                    <p className="font-semibold text-wood-900">
                      {formatINR(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between bg-cream px-4 py-3.5 border-t border-wood-200">
                <span className="font-medium text-wood-900">Subtotal</span>
                <span className="font-display text-3xl text-sakura-600">
                  {formatINR(subtotal)}
                </span>
              </div>
            </div>

            <label className="mb-6 flex items-start gap-3 rounded-2xl border border-wood-200 bg-white p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={swdConsent}
                onChange={(e) => setSwdConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-wood-200 text-sakura-600 focus:ring-sakura-600"
              />
              <span className="text-sm text-wood-900">
                The amount will be deducted from SWD account. I give my consent
                to deduct <strong>{formatINR(subtotal)}</strong> from my SWD
                account.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button variant="secondary" onClick={() => setStep(3)}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Edit Recipient
              </Button>
              <Button
                size="lg"
                loading={submitting}
                onClick={handleConfirmOrder}
                disabled={!salesOpen || !swdConsent}
              >
                {submitting ? "Reserving Stock..." : "Confirm and Place Order"}
                {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </div>
          </GlassPanel>
        )}

        {/* STEP 5: OTP Verification */}
        {step === 5 && placedOrder && (
          <GlassPanel
            tone="form"
            className="mx-auto max-w-md p-6 sm:p-8 text-center"
          >
            <div className="mx-auto mb-3 flex justify-center">
              <KeyArt className="h-14 w-14" />
            </div>
            <h1 className="font-display text-3xl text-wood-900">
              Enter Stall OTP
            </h1>
            <p className="mt-2 text-sm text-wood-700">
              Ask the admin at <strong>{placedOrder.mess}</strong> for the
              6-digit OTP for order{" "}
              <span className="font-mono font-semibold text-sakura-600">
                {placedOrder.order_code}
              </span>
              .
            </p>

            <div className="mt-4 flex justify-center">
              <Badge variant={secondsLeft <= 120 ? "warning" : "lavender"}>
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Expires in {formatCountdown(secondsLeft)}
              </Badge>
            </div>

            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <Input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                placeholder="• • • • • •"
                className="text-center font-mono text-2xl tracking-[0.4em] py-3"
                aria-label="6-digit stall OTP"
                required
              />
              <Button
                type="submit"
                size="lg"
                loading={submitting}
                disabled={otpInput.length !== 6 || secondsLeft === 0}
                className="w-full"
              >
                {submitting ? "Verifying..." : "Verify OTP & Confirm Order"}
              </Button>
            </form>

            {mode === "demo" && (
              <p className="mt-4 text-[11px] text-wood-700">
                Demo tip: Open{" "}
                <Link
                  href="/admin/otp"
                  target="_blank"
                  className="underline font-medium text-sakura-600"
                >
                  /admin/otp
                </Link>{" "}
                in a new tab to read this order&apos;s live OTP.
              </p>
            )}
          </GlassPanel>
        )}

        {/* STEP 6: Thank-you & Printable Receipt */}
        {step === 6 && placedOrder && (
          <div className="space-y-6">
            <FloatingBalloons className="no-print" />
            <div className="no-print text-center">
              <div className="mx-auto mb-3 flex justify-center">
                <WrappedGiftArt className="h-16 w-16" />
              </div>
              <h1 className="font-display text-4xl text-wood-900">
                Thank You!
              </h1>
              <p className="mt-2 text-sm text-wood-700 max-w-md mx-auto">
                {placedOrder.is_self_gift
                  ? `Your order is confirmed! Please collect your craft right now at ${placedOrder.mess}.`
                  : "Your order is received and will be delivered shortly."}
              </p>
              {!placedOrder.is_self_gift && emailStatus && (
                <p className="mt-1.5 text-xs text-wood-700">
                  {emailStatus === "queued"
                    ? "The recipient will be notified anonymously in our end-of-day collection email."
                    : emailStatus === "sent"
                    ? "An anonymous collection email has been sent to the recipient."
                    : "The recipient email will be handled by the stall admin."}
                </p>
              )}
            </div>

            <ReceiptView order={placedOrder} showPrintButton />

            <div className="no-print flex flex-wrap justify-center gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setCart({});
                  setPlacedOrder(null);
                  setOtpInput("");
                  setRecipientName("");
                  setRecipientId("");
                  setRecipientPhone("");
                  setIsSelfGift(false);
                  setSwdConsent(false);
                  setStep(1);
                }}
              >
                Place Another Order
              </Button>
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-full bg-sakura-600 px-5 py-2.5 text-sm font-medium text-white shadow-soft hover:bg-sakura-700 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sakura-600 focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
              >
                Back to Home
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </PageBackground>
  );
}
