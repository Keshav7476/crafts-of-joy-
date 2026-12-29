"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  Alert,
  Button,
  Card,
  Footer,
  Input,
  ListRow,
  Modal,
  Navbar,
  NotePill,
  PageBackground,
  Panel,
} from "@/components/ui";
import { BouquetArt } from "@/components/artwork";
import { ALLOWED_DOMAIN, EVENT_SCHEDULE, MESSES } from "@/lib/constants";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase";
import { isValidBitsEmail } from "@/lib/id-validator";

const ARTISAN_HIGHLIGHTS = [
  {
    name: "Sattari Mahila SHG",
    craft: "Hand-painted terracotta diyas",
    story:
      "Fourteen women artisans shaping, kiln-firing, and hand-painting festive clay pieces.",
    icon: <Sparkles className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />,
  },
  {
    name: "Canacona Bamboo Collective",
    craft: "Woven bamboo gift baskets",
    story:
      "Locally harvested bamboo crafted into durable, plastic-free hampers.",
    icon: <HeartHandshake className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />,
  },
  {
    name: "Mapusa Craft Circle",
    craft: "Embroidered cotton totes",
    story:
      "Traditional hand-embroidery motifs stitched onto natural unbleached cotton.",
    icon: <HeartHandshake className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />,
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

    setLoginError("");
    setShowLoginModal(true);
  }

  function handleDemoLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    const cleanEmail = demoEmail.trim().toLowerCase();
    if (!demoName.trim()) {
      setLoginError("Please enter your full name so your order receipt shows it.");
      return;
    }
    if (!isValidBitsEmail(cleanEmail)) {
      setLoginError(
        `Please sign in with an email ending in ${ALLOWED_DOMAIN}.`
      );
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
    <PageBackground theme="rose">
      <Navbar />

      <main className="mx-auto w-full max-w-card flex-1 space-y-12 px-4 pt-4 pb-16 sm:px-6 sm:pt-6">
        {/* Hero Greeting Card + Overlapping NotePill */}
        <section>
          <Card fold className="p-6 sm:p-12">
            <div className="grid gap-8 min-[860px]:grid-cols-2 min-[860px]:items-center min-[860px]:gap-12">
              {/* Bouquet artwork first below 860px, right column on wide screens */}
              <div className="order-1 flex justify-center min-[860px]:order-2">
                <BouquetArt className="w-full max-w-[300px] sm:max-w-[340px]" />
              </div>

              <div className="order-2 space-y-6 min-[860px]:order-1">
                <h1 className="font-display text-display font-semibold text-ink">
                  Send a handmade{" "}
                  <span className="italic text-accent-text">craft of joy</span>{" "}
                  anonymously.
                </h1>
                <p className="max-w-[54ch] text-body md:text-body-lg text-ink-2">
                  Every gift is handcrafted by local Self-Help Group women across
                  Goa. Surprise a friend with an anonymous gift, or pick one up
                  for yourself at our A, C, and D Mess stalls.
                </p>

                <div className="space-y-3 pt-2">
                  <Button loading={loading} onClick={handleLoginClick}>
                    {loading ? "Redirecting" : "Sign in with BITS"}
                    {!loading && (
                      <ArrowRight
                        className="h-5 w-5 stroke-[1.75]"
                        aria-hidden="true"
                      />
                    )}
                  </Button>
                  <p className="flex items-center gap-2 text-small text-ink-2">
                    <ShieldCheck
                      className="h-5 w-5 shrink-0 stroke-[1.75] text-success-text"
                      aria-hidden="true"
                    />
                    <span>Available for {ALLOWED_DOMAIN} accounts.</span>
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <NotePill
            items={[
              {
                icon: (
                  <CalendarDays
                    className="h-5 w-5 stroke-[1.75]"
                    aria-hidden="true"
                  />
                ),
                text: "8 days of gifting",
              },
              {
                icon: (
                  <MapPin className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                ),
                text: "A, C, and D Mess stalls",
              },
              {
                icon: (
                  <HeartHandshake
                    className="h-5 w-5 stroke-[1.75]"
                    aria-hidden="true"
                  />
                ),
                text: "100% SHG handmade",
              },
            ]}
          />
        </section>

        {/* Artisans Section */}
        <section className="space-y-6 pt-4">
          <div className="max-w-[65ch] space-y-2">
            <h2 className="font-display text-heading font-semibold text-ink">
              Crafted by <span className="italic text-accent-text">women</span>{" "}
              across Goa
            </h2>
            <p className="text-body md:text-body-lg text-ink-2">
              No online payment is collected. The order amount is deducted from
              your SWD account, supporting women-led livelihoods.
            </p>
          </div>

          <Panel className="px-6 py-2 sm:px-8">
            {ARTISAN_HIGHLIGHTS.map((item) => (
              <ListRow
                key={item.name}
                icon={item.icon}
                title={item.name}
                description={`${item.craft}. ${item.story}`}
              />
            ))}
          </Panel>
        </section>

        {/* Schedule & Stall Flow */}
        <section className="grid gap-6 md:grid-cols-2">
          <Panel className="p-6 sm:p-8">
            <h2 className="mb-4 font-display text-subheading font-semibold text-ink">
              Eight day schedule
            </h2>
            <div>
              {EVENT_SCHEDULE.map((row) => (
                <ListRow
                  key={row.days}
                  icon={
                    <CalendarDays
                      className="h-5 w-5 stroke-[1.75]"
                      aria-hidden="true"
                    />
                  }
                  title={`${row.label}: ${row.days}`}
                  description={row.detail}
                />
              ))}
            </div>
          </Panel>

          <Panel className="p-6 sm:p-8">
            <h2 className="mb-4 font-display text-subheading font-semibold text-ink">
              How stall buying works
            </h2>
            <div>
              <ListRow
                numeral="1"
                title="Visit a mess stall"
                description={`Stop by any stall (${MESSES.join(", ")}) in person on a sales day.`}
              />
              <ListRow
                numeral="2"
                title="Sign in and choose gifts"
                description={`Log in with your ${ALLOWED_DOMAIN} account, pick handmade gifts, and enter recipient details or select Gift to myself.`}
              />
              <ListRow
                numeral="3"
                title="Confirm with stall OTP"
                description="Enter the one-time OTP shared by the stall admin within 10 minutes to confirm your order."
              />
              <ListRow
                numeral="4"
                title="Save your receipt"
                description="Print your receipt. Your recipient receives an anonymous email with their pickup stall."
              />
            </div>
          </Panel>
        </section>
      </main>

      <Footer />

      {/* Fallback Demo Sign-In Modal */}
      <Modal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        title="BITS Goa student sign in"
        subtitle={`Enter your ${ALLOWED_DOMAIN} email to continue in Demo Mode.`}
      >
        <form onSubmit={handleDemoLoginSubmit} className="space-y-4">
          <Input
            label="Full name"
            placeholder="e.g. Aarav Kulkarni"
            value={demoName}
            onChange={(e) => setDemoName(e.target.value)}
            required
          />
          <Input
            label="Institutional email"
            type="email"
            placeholder="e.g. f20251103@goa.bits-pilani.ac.in"
            value={demoEmail}
            onChange={(e) => setDemoEmail(e.target.value)}
            hint="Use student ID 2025B7PS1103G when testing with f20251103@goa.bits-pilani.ac.in."
            required
          />

          {loginError && <Alert variant="danger">{loginError}</Alert>}

          <div className="pt-2">
            <Button type="submit" className="w-full">
              Open order form
              <ArrowRight className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </Modal>
    </PageBackground>
  );
}
