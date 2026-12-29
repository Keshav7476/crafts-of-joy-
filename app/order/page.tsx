"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Minus,
  Plus,
  Store,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Footer,
  IconButton,
  Input,
  ItemCard,
  Navbar,
  PageBackground,
  Panel,
  Select,
  Stepper,
} from "@/components/ui";
import type { PageTheme } from "@/components/ui";
import {
  BalloonsArt,
  GiftBoxArt,
  RibbonBowArt,
} from "@/components/artwork";
import { ReceiptView } from "@/components/ReceiptView";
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

const STEP_THEMES: Record<Step, PageTheme> = {
  1: "teal",
  2: "lavender",
  3: "moss",
  4: "teal",
  5: "teal",
  6: "rose",
};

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
        setErrorMsg("Unable to load products right now. Please refresh the page.");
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
      const next = Math.max(
        0,
        Math.min(maxAvailable, (prev[productId] || 0) + delta)
      );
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
      setErrorMsg(`Please sign in with an email ending in ${ALLOWED_DOMAIN}.`);
      return;
    }
    const idCheck = validateBuyerIdMatchesEmail(buyerId, buyerEmail);
    if (!idCheck.valid) {
      setErrorMsg(
        "Your student ID does not match the signed-in email. Check the year and last four digits."
      );
      return;
    }
    if (!isValidPhone(buyerPhone)) {
      setErrorMsg("Please enter a valid 10 digit phone number.");
      return;
    }
    setStep(2);
  }

  function handleNextFromStep2() {
    setErrorMsg("");
    if (selectedItems.length === 0) {
      setErrorMsg("Please select at least one gift before continuing.");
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
      setErrorMsg("Please enter the recipient name.");
      return;
    }
    const recCheck = deriveEmailFromId(recipientId);
    if (!recCheck.valid) {
      setErrorMsg("Please enter a valid recipient student ID ending with G.");
      return;
    }
    if (!isValidPhone(recipientPhone)) {
      setErrorMsg("Please enter a valid 10 digit recipient phone number.");
      return;
    }
    setStep(4);
  }

  async function handleConfirmOrder() {
    setErrorMsg("");
    if (!swdConsent) {
      setErrorMsg(
        "Please check the consent box to allow SWD account deduction before placing your order."
      );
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
        setErrorMsg(data.error || "Could not place order. Please review your entries.");
        return;
      }
      setPlacedOrder(data.order as SafeOrder);
      setStep(5);
    } catch {
      setErrorMsg("Network error while placing order. Please try again.");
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
        setErrorMsg(data.error || "That OTP did not match. Ask the stall admin to repeat it.");
        return;
      }
      setPlacedOrder(data.order as SafeOrder);
      setEmailStatus(data.emailStatus || "");
      setStep(6);
    } catch {
      setErrorMsg("Network error while verifying OTP. Please try again.");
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
      <PageBackground theme="rose">
        <Navbar />
        <main className="mx-auto flex w-full max-w-card flex-1 flex-col items-center justify-center gap-4 px-4 py-12">
          <GiftBoxArt className="h-14 w-14" />
          <p className="text-body text-ink-2">
            Loading Crafts of Joy stall catalog...
          </p>
        </main>
        <Footer />
      </PageBackground>
    );
  }

  if (!buyerEmail) {
    return (
      <PageBackground theme="rose">
        <Navbar />
        <main className="mx-auto flex w-full max-w-card flex-1 items-center justify-center px-4 py-12 sm:px-6">
          <Card className="max-w-lg p-8 sm:p-12 text-center">
            <div className="mx-auto mb-6 flex justify-center">
              <GiftBoxArt className="h-14 w-14" />
            </div>
            <h1 className="font-display text-heading font-semibold text-ink">
              Sign in required
            </h1>
            <p className="mt-3 text-body text-ink-2">
              Please sign in with your {ALLOWED_DOMAIN} account on the home page
              before placing an order.
            </p>
            <div className="mt-8 flex justify-center">
              <Link
                href="/"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-base font-bold text-white shadow-accent transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
              >
                <ArrowLeft className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                Back to home
              </Link>
            </div>
          </Card>
        </main>
        <Footer />
      </PageBackground>
    );
  }

  const activeTheme = STEP_THEMES[step];

  return (
    <PageBackground theme={activeTheme}>
      <Navbar />

      <main className="mx-auto w-full max-w-card flex-1 space-y-6 px-4 py-4 sm:px-6 sm:py-6">
        <Stepper steps={STEP_LABELS} currentStep={step} />

        {/* Closed Sales Banner */}
        {!salesOpen && step < 5 && (
          <Alert variant="warning" title="Sales are currently closed">
            Orders can only be placed during stall hours when the admin opens
            sales. Check back at the stall once hours open.
          </Alert>
        )}

        {/* Demo Mode Notice */}
        {mode === "demo" && step === 1 && (
          <div className="no-print">
            <Alert variant="info">
              Demo Mode is running with local sample stock. You can read live
              order OTPs on the{" "}
              <Link
                href="/admin/otp"
                className="font-bold text-accent-text underline underline-offset-4"
                target="_blank"
              >
                Admin OTP page
              </Link>
              .
            </Alert>
          </div>
        )}

        {errorMsg && (
          <div className="no-print">
            <Alert variant="danger">{errorMsg}</Alert>
          </div>
        )}

        {/* STEP 1: Buyer Details (Teal) */}
        {step === 1 && (
          <Card className="p-6 sm:p-12">
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/[0.16] pb-6">
                <div>
                  <h1 className="font-display text-heading font-semibold text-ink">
                    Buyer <span className="italic text-accent-text">details</span>
                  </h1>
                  <p className="mt-2 text-body text-ink-2">
                    Enter your ID, phone number, and select the mess stall where
                    you are standing.
                  </p>
                </div>
                <RibbonBowArt className="h-12 w-12 shrink-0" />
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <Input label="Full name" value={buyerName} readOnly />
                <Input
                  label={`Signed-in email (${ALLOWED_DOMAIN})`}
                  type="email"
                  value={buyerEmail}
                  readOnly
                />
                <Input
                  label="Student ID"
                  className="uppercase"
                  value={buyerId}
                  onChange={(e) => setBuyerId(e.target.value)}
                  placeholder="e.g. 2025B7PS1103G"
                  error={
                    buyerIdCheck && !buyerIdCheck.valid
                      ? "Student ID does not match your email."
                      : undefined
                  }
                  hint={
                    buyerIdCheck?.valid
                      ? `Matches ${buyerIdCheck.email}`
                      : undefined
                  }
                />
                <Input
                  label="Phone number"
                  type="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                />
              </div>

              <div className="space-y-3 border-t border-ink/[0.16] pt-6">
                <p className="text-small font-semibold text-ink">
                  Stall where you are ordering
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {MESSES.map((m) => {
                    const selected = mess === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMess(m);
                          setCart({});
                        }}
                        className={`flex min-h-[56px] items-center justify-center gap-3 rounded-2xl px-4 py-3 text-body font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text ${
                          selected
                            ? "bg-accent text-white shadow-accent"
                            : "bg-soft text-ink hover:bg-blob"
                        }`}
                      >
                        <Store
                          className="h-5 w-5 shrink-0 stroke-[1.75]"
                          aria-hidden="true"
                        />
                        <span>{m}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/[0.16] pt-6">
                <Link
                  href="/"
                  className="inline-flex min-h-[48px] items-center gap-2 text-base font-bold text-accent-text underline decoration-accent-text/60 underline-offset-4 hover:decoration-accent-text"
                >
                  <ArrowLeft className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  Back home
                </Link>
                <Button onClick={handleNextFromStep1} disabled={!salesOpen}>
                  Select products
                  <ArrowRight className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* STEP 2: Select Products (Lavender) */}
        {step === 2 && (
          <Card className="p-6 sm:p-12">
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/[0.16] pb-6">
                <div>
                  <h1 className="font-display text-heading font-semibold text-ink">
                    Select <span className="italic text-accent-text">gifts</span>
                  </h1>
                  <p className="mt-2 text-body text-ink-2">
                    Showing live stock available at {mess}.
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-small text-ink-2">Subtotal</p>
                  <p className="font-display text-heading font-semibold tabular-nums text-accent-text">
                    {formatINR(subtotal)}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product, idx) => {
                  const available = product.stock[mess].available;
                  const qty = cart[product.id] || 0;
                  const outOfStock = available <= 0;
                  const lowStock =
                    available > 0 && available <= product.low_stock_threshold;

                  return (
                    <ItemCard
                      key={product.id}
                      muted={outOfStock}
                      art={
                        idx % 2 === 0 ? (
                          <GiftBoxArt className="h-12 w-12" />
                        ) : (
                          <RibbonBowArt className="h-10 w-10" />
                        )
                      }
                      meta={
                        outOfStock ? (
                          <Badge variant="danger">Out of stock</Badge>
                        ) : lowStock ? (
                          <Badge variant="warning">Only {available} left</Badge>
                        ) : (
                          <Badge variant="success">{available} left</Badge>
                        )
                      }
                      title={product.name}
                      detail={product.description}
                      action={
                        <div className="flex w-full items-center justify-between gap-3">
                          <span className="font-display text-subheading font-semibold tabular-nums text-ink">
                            {formatINR(product.price)}
                          </span>

                          {outOfStock ? (
                            <span className="text-small font-semibold text-ink-2">
                              Unavailable
                            </span>
                          ) : qty === 0 ? (
                            <Button
                              variant="quiet"
                              onClick={() => updateQty(product.id, 1, available)}
                            >
                              Add gift
                            </Button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <IconButton
                                aria-label={`Decrease quantity of ${product.name}`}
                                onClick={() =>
                                  updateQty(product.id, -1, available)
                                }
                              >
                                <Minus
                                  className="h-5 w-5 stroke-[1.75]"
                                  aria-hidden="true"
                                />
                              </IconButton>
                              <span className="w-6 text-center text-body font-bold text-ink">
                                {qty}
                              </span>
                              <IconButton
                                aria-label={`Increase quantity of ${product.name}`}
                                onClick={() => updateQty(product.id, 1, available)}
                                disabled={qty >= available}
                              >
                                <Plus
                                  className="h-5 w-5 stroke-[1.75]"
                                  aria-hidden="true"
                                />
                              </IconButton>
                            </div>
                          )}
                        </div>
                      }
                    />
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/[0.16] pt-6">
                <Button variant="secondary" onClick={() => setStep(1)}>
                  <ArrowLeft className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  Buyer details
                </Button>
                <Button
                  onClick={handleNextFromStep2}
                  disabled={selectedItems.length === 0}
                >
                  Recipient details
                  <ArrowRight className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* STEP 3: Recipient Details (Moss) */}
        {step === 3 && (
          <Card className="p-6 sm:p-12">
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/[0.16] pb-6">
                <div>
                  <h1 className="font-display text-heading font-semibold text-ink">
                    Recipient{" "}
                    <span className="italic text-accent-text">details</span>
                  </h1>
                  <p className="mt-2 text-body text-ink-2">
                    Your Crafts of Joy gift stays anonymous.
                  </p>
                </div>
                <BalloonsArt className="h-20 w-32 shrink-0" />
              </div>

              <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl bg-soft px-4 py-3 text-body font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={isSelfGift}
                  onChange={(e) => setIsSelfGift(e.target.checked)}
                  className="h-5 w-5 rounded border-ink/[0.28] text-accent focus:ring-accent-text"
                />
                <span>Gift to myself</span>
              </label>

              {!isSelfGift && (
                <div className="grid gap-6 sm:grid-cols-2">
                  <Input
                    label="Recipient name"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Meera Nair"
                  />
                  <Input
                    label="Recipient student ID"
                    className="uppercase"
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    placeholder="e.g. 2025H1030131G"
                    error={
                      recipientIdCheck && !recipientIdCheck.valid
                        ? "Enter a valid BITS Goa ID ending with G."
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
                    placeholder="e.g. 9876543211"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/[0.16] pt-6">
                <Button variant="secondary" onClick={() => setStep(2)}>
                  <ArrowLeft className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  Select products
                </Button>
                <Button onClick={handleNextFromStep3}>
                  Review order
                  <ArrowRight className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* STEP 4: Review Order (Teal) */}
        {step === 4 && (
          <Card className="p-6 sm:p-12">
            <div className="space-y-8">
              <div className="border-b border-ink/[0.16] pb-6">
                <h1 className="font-display text-heading font-semibold text-ink">
                  Review <span className="italic text-accent-text">order</span>
                </h1>
                <p className="mt-2 text-body text-ink-2">
                  Confirm every detail before generating your stall OTP.
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <Panel className="space-y-2 p-6">
                  <p className="text-small font-bold text-ink-2">Buyer</p>
                  <p className="text-body font-semibold text-ink">
                    {buyerName}
                  </p>
                  <p className="text-small text-ink-2">
                    {buyerId.toUpperCase()}
                  </p>
                  <p className="text-small text-ink-2">{buyerEmail}</p>
                  <p className="text-small text-ink-2">{buyerPhone}</p>
                  <div className="pt-2">
                    <Badge variant="soft">Stall: {mess}</Badge>
                  </div>
                </Panel>

                <Panel className="space-y-2 p-6">
                  <p className="text-small font-bold text-ink-2">Recipient</p>
                  {isSelfGift ? (
                    <p className="text-body font-semibold text-success-text">
                      Gift to myself, collect now at {mess}
                    </p>
                  ) : (
                    <>
                      <p className="text-body font-semibold text-ink">
                        {recipientName}
                      </p>
                      <p className="text-small text-ink-2">
                        {recipientId.toUpperCase()}
                      </p>
                      <p className="text-small text-ink-2">
                        {recipientIdCheck?.email}
                      </p>
                      <p className="text-small text-ink-2">
                        Hostel {recipientHostel}, {recipientPhone}
                      </p>
                      <div className="pt-2">
                        <Badge variant="soft">
                          Pickup: {getMessFromHostel(recipientHostel, mess)}
                        </Badge>
                      </div>
                    </>
                  )}
                </Panel>
              </div>

              <Panel className="p-6">
                <p className="mb-4 text-small font-bold text-ink-2">
                  Selected gifts
                </p>
                <div className="divide-y divide-ink/[0.16]">
                  {selectedItems.map((item) => (
                    <div
                      key={item.product_id}
                      className="flex items-center justify-between gap-4 py-3 text-body"
                    >
                      <div>
                        <p className="font-semibold text-ink">{item.name}</p>
                        <p className="text-small text-ink-2">
                          {formatINR(item.price)} x {item.quantity}
                        </p>
                      </div>
                      <p className="font-semibold tabular-nums text-ink">
                        {formatINR(item.price * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-ink/[0.16] pt-4">
                  <span className="text-body font-bold text-ink">Total</span>
                  <span className="font-display text-heading font-semibold tabular-nums text-accent-text">
                    {formatINR(subtotal)}
                  </span>
                </div>
              </Panel>

              <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-soft px-4 py-4 text-body text-ink">
                <input
                  type="checkbox"
                  checked={swdConsent}
                  onChange={(e) => setSwdConsent(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 rounded border-ink/[0.28] text-accent focus:ring-accent-text"
                />
                <span>
                  The amount will be deducted from my SWD account. I consent to
                  deduct <strong>{formatINR(subtotal)}</strong> from my SWD
                  account.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/[0.16] pt-6">
                <Button variant="secondary" onClick={() => setStep(3)}>
                  <ArrowLeft className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  Edit recipient
                </Button>
                <Button
                  loading={submitting}
                  onClick={handleConfirmOrder}
                  disabled={!salesOpen || !swdConsent}
                >
                  {submitting ? "Placing order" : "Place order"}
                  {!submitting && (
                    <ArrowRight
                      className="h-5 w-5 stroke-[1.75]"
                      aria-hidden="true"
                    />
                  )}
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* STEP 5: OTP Verification (Teal) */}
        {step === 5 && placedOrder && (
          <Card className="mx-auto max-w-lg p-6 sm:p-12 text-center">
            <div className="space-y-6">
              <div className="mx-auto flex justify-center">
                <GiftBoxArt className="h-14 w-14" />
              </div>
              <div>
                <h1 className="font-display text-heading font-semibold text-ink">
                  Enter stall <span className="italic text-accent-text">OTP</span>
                </h1>
                <p className="mt-2 text-body text-ink-2">
                  Ask the admin at {placedOrder.mess} for the 6 digit OTP for
                  order {placedOrder.order_code}.
                </p>
              </div>

              <div className="flex justify-center">
                <Badge variant={secondsLeft <= 120 ? "warning" : "soft"}>
                  <Clock className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  Expires in {formatCountdown(secondsLeft)}
                </Badge>
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <Input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="text-center text-subheading font-bold tracking-[0.35em]"
                  aria-label="6 digit stall OTP"
                  required
                />
                <Button
                  type="submit"
                  loading={submitting}
                  disabled={otpInput.length !== 6 || secondsLeft === 0}
                  className="w-full"
                >
                  {submitting ? "Verifying" : "Verify OTP"}
                </Button>
              </form>

              {mode === "demo" && (
                <p className="text-small text-ink-2">
                  In Demo Mode, you can open the{" "}
                  <Link
                    href="/admin/otp"
                    target="_blank"
                    className="font-bold text-accent-text underline underline-offset-4"
                  >
                    Admin OTP page
                  </Link>{" "}
                  in another tab to read this OTP.
                </p>
              )}
            </div>
          </Card>
        )}

        {/* STEP 6: Thank-You & Receipt (Rose) */}
        {step === 6 && placedOrder && (
          <div className="space-y-8">
            <Card className="no-print p-6 sm:p-12 text-center">
              <div className="space-y-4">
                <div className="flex justify-center">
                  <BalloonsArt className="h-20 w-32" />
                </div>
                <h1 className="font-display text-display font-semibold text-ink">
                  Thank <span className="italic text-accent-text">you</span>!
                </h1>
                <p className="mx-auto max-w-[50ch] text-body md:text-body-lg text-ink-2">
                  {placedOrder.is_self_gift
                    ? `Your order is confirmed. Collect your craft now at ${placedOrder.mess}.`
                    : "Your order is confirmed and will be delivered shortly."}
                </p>
                {!placedOrder.is_self_gift && emailStatus && (
                  <p className="text-small text-ink-2">
                    {emailStatus === "queued"
                      ? "The recipient will be notified anonymously in our collection email."
                      : emailStatus === "sent"
                      ? "An anonymous collection email has been sent to the recipient."
                      : "The recipient email will be handled by the stall admin."}
                  </p>
                )}
              </div>
            </Card>

            <ReceiptView order={placedOrder} showPrintButton />

            <div className="no-print flex flex-wrap items-center justify-center gap-6 pt-2">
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
                Place another order
              </Button>
              <Link
                href="/"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-accent px-6 py-3 text-base font-bold text-white shadow-accent transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-desk"
              >
                Back to home
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </PageBackground>
  );
}
