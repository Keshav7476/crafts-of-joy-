"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  HeartHandshake,
  MapPin,
  Play,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  Alert,
  Badge,
  Button,
  Footer,
  GlassPanel,
  Input,
  ListRow,
  Modal,
  PageBackground,
} from "@/components/ui";
import {
  GiftTagArt,
  KeyArt,
  RibbonArt,
  StallArt,
  WrappedGiftArt,
} from "@/components/artwork";
import { ALLOWED_DOMAIN, EVENT_SCHEDULE, MESSES } from "@/lib/constants";
import { getSupabaseBrowserClient, isSupabaseClientConfigured } from "@/lib/supabase";
import { isValidBitsEmail } from "@/lib/id-validator";

const ARTISAN_HIGHLIGHTS = [
  {
    name: "Sattari Mahila SHG",
    craft: "Hand-Painted Terracotta Diyas",
    story: "14 women artisans shaping, kiln-firing, and hand-painting festive clay pieces.",
    icon: <Sparkles className="h-4 w-4" aria-hidden="true" />,
  },
  {
    name: "Canacona Bamboo Collective",
    craft: "Woven Bamboo Gift Baskets",
    story: "Locally harvested bamboo crafted into durable, plastic-free hampers.",
    icon: <RibbonArt className="h-4 w-4" />,
  },
  {
    name: "Mapusa Craft Circle",
    craft: "Embroidered Cotton Totes",
    story: "Traditional hand-embroidery motifs stitched onto natural unbleached cotton.",
    icon: <HeartHandshake className="h-4 w-4" aria-hidden="true" />,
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
              prompt: "select_account",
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
    <PageBackground variant="sakura">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <GlassPanel className="p-6 sm:p-10">
                <Badge variant="lavender" className="mb-5">
                  <Sparkles className="h-3.5 w-3.5 text-sakura-600" aria-hidden="true" />
                  8-Day Campus Gifting Festival
                </Badge>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.08] tracking-tight text-wood-900">
                  Send a handmade{" "}
                  <span className="text-sakura-600">Craft of Joy</span>{" "}
                  anonymously.
                </h1>
                <p className="mt-5 max-w-xl text-base text-wood-700 sm:text-lg leading-relaxed">
                  Every gift is handcrafted by local Self-Help Group (SHG) women
                  across Goa. Surprise a friend with an anonymous gift, or treat
                  yourself at our A, C, and D Mess stalls.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Button
                    size="lg"
                    loading={loading}
                    onClick={handleLoginClick}
                  >
                    {loading ? "Redirecting..." : "Login with BITS Google"}
                    {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </Button>
                  <p className="text-xs text-wood-700 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                    Restricted to{" "}
                    <code className="rounded-full bg-wood-100 px-2 py-0.5 font-mono text-wood-900">
                      {ALLOWED_DOMAIN}
                    </code>
                  </p>
                </div>

                <div className="mt-9 grid grid-cols-3 gap-4 border-t border-wood-200/80 pt-6 max-w-lg">
                  <div>
                    <p className="font-display text-2xl sm:text-3xl text-wood-900">
                      8 Days
                    </p>
                    <p className="text-xs text-wood-700">Sales &amp; distribution</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl sm:text-3xl text-wood-900">
                      3 Stalls
                    </p>
                    <p className="text-xs text-wood-700">A, C &amp; D Mess</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl sm:text-3xl text-wood-900">
                      100%
                    </p>
                    <p className="text-xs text-wood-700">SHG women made</p>
                  </div>
                </div>
              </GlassPanel>
            </div>

            {/* Making-Of Video Showcase */}
            <div className="lg:col-span-5">
              <GlassPanel className="p-3 sm:p-4">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-sakura-600 via-sakura-700 to-wood-900 flex flex-col items-center justify-center p-6 text-center text-white">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 border border-white/30">
                    <Play className="h-7 w-7 fill-white text-white ml-1" aria-hidden="true" />
                  </div>
                  <p className="font-display text-2xl text-white">
                    Behind the Crafts
                  </p>
                  <p className="mt-2 max-w-xs text-xs text-sakura-100 leading-relaxed">
                    Watch how our SHG women artisans shape, paint, weave, and
                    pack every Crafts of Joy gift by hand.
                  </p>
                </div>
                <div className="flex items-center justify-between px-2 pt-3 pb-1 text-xs text-wood-700">
                  <span className="flex items-center gap-1.5 font-medium text-wood-900">
                    <HeartHandshake className="h-4 w-4 text-sakura-600" aria-hidden="true" />
                    Supporting 6 Goan Women Collectives
                  </span>
                  <span>2026 Edition</span>
                </div>
              </GlassPanel>
            </div>
          </div>
        </section>

        {/* SHG Artisans Section */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-2xl mb-6">
            <h2 className="font-display text-3xl sm:text-4xl text-wood-900">
              Meet the SHG Women Behind Every Gift
            </h2>
            <p className="mt-2 text-sm text-wood-700 sm:text-base">
              No online payment is collected — the amount is deducted from your
              SWD account, supporting women-led livelihoods.
            </p>
          </div>

          <GlassPanel className="px-6 py-2 sm:px-8">
            {ARTISAN_HIGHLIGHTS.map((item) => (
              <ListRow
                key={item.name}
                icon={item.icon}
                title={item.name}
                description={item.story}
                trailing={<Badge variant="sakura">{item.craft}</Badge>}
              />
            ))}
          </GlassPanel>
        </section>

        {/* Schedule & Stalls */}
        <section className="border-t border-wood-200/70 bg-lavender-100/45">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="grid gap-6 md:grid-cols-2">
              <GlassPanel className="p-6 sm:p-7">
                <div className="flex items-center gap-2 text-sakura-600 font-medium text-sm mb-3">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  8-Day Schedule
                </div>
                <div>
                  {EVENT_SCHEDULE.map((row) => (
                    <ListRow
                      key={row.days}
                      title={row.label}
                      description={row.detail}
                      trailing={<Badge variant="lavender">{row.days}</Badge>}
                    />
                  ))}
                </div>
              </GlassPanel>

              <GlassPanel className="p-6 sm:p-7">
                <div className="flex items-center gap-2 text-sakura-600 font-medium text-sm mb-3">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  How Stall-Only Buying Works
                </div>
                <div>
                  <ListRow
                    icon={<StallArt className="h-4 w-4" />}
                    title="1. Visit a stall"
                    description={`Visit any stall (${MESSES.join(", ")}) in person on a sales day.`}
                  />
                  <ListRow
                    icon={<GiftTagArt className="h-5 w-5" />}
                    title="2. Sign in and choose gifts"
                    description={`Log in with your ${ALLOWED_DOMAIN} account, pick handmade gifts, and enter recipient details (or tick Gift to myself).`}
                  />
                  <ListRow
                    icon={<KeyArt className="h-5 w-5" />}
                    title="3. Confirm with OTP"
                    description="Enter the one-time OTP given by the stall admin (valid for 10 minutes) to confirm your order."
                  />
                  <ListRow
                    icon={<WrappedGiftArt className="h-5 w-5" />}
                    title="4. Print receipt & celebrate"
                    description="Print your receipt! Your recipient receives an anonymous email telling them which stall to collect from tomorrow."
                  />
                </div>
              </GlassPanel>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Demo / Fallback Login Modal */}
      <Modal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        title="BITS Goa Student Login"
        subtitle={`Demo Mode active. Enter your ${ALLOWED_DOMAIN} email to continue.`}
      >
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-lavender-100/80 px-4 py-3">
          <GiftTagArt className="h-9 w-9 shrink-0" />
          <p className="text-xs text-wood-700 leading-relaxed">
            Restricted to <span className="font-mono text-wood-900">{ALLOWED_DOMAIN}</span>
          </p>
        </div>

        <form onSubmit={handleDemoLoginSubmit} className="space-y-4">
          <Input
            label="Full Name"
            placeholder="e.g. Aarav Kulkarni"
            value={demoName}
            onChange={(e) => setDemoName(e.target.value)}
            required
          />
          <Input
            label="Institutional Email"
            type="email"
            placeholder="e.g. f20251103@goa.bits-pilani.ac.in"
            value={demoEmail}
            onChange={(e) => setDemoEmail(e.target.value)}
            hint="Tip: With f20251103@goa.bits-pilani.ac.in, use ID 2025B7PS1103G."
            required
          />

          {loginError && <Alert variant="danger">{loginError}</Alert>}

          <Button type="submit" size="lg" className="w-full">
            Continue to Order Form
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      </Modal>
    </PageBackground>
  );
}
