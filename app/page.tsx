"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  HeartHandshake,
  Image as ImageIcon,
  Mic,
  Music,
  MessageSquare,
  Play,
  Store,
} from "lucide-react";
import {
  Alert,
  ArtBlob,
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
  buttonClasses,
} from "@/components/ui";
import { ALLOWED_DOMAIN, MESSES } from "@/lib/constants";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase";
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
      setLoginError(`Only ${ALLOWED_DOMAIN} email addresses are allowed. Use your campus email.`);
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

      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12 space-y-16 sm:space-y-20">
        {/* Hero Greeting Card with vertical fold + floating NotePill */}
        <section className="relative">
          <Card fold padding="lg" className="pb-14 sm:pb-16">
            <div className="grid items-center gap-8 min-[860px]:grid-cols-2 min-[860px]:gap-14">
              {/* Bouquet artwork first on phones, right half on desktop */}
              <div className="min-[860px]:order-2 flex flex-col items-center">
                <ArtBlob variant="bouquet" />
              </div>

              {/* Left half copy */}
              <div className="min-[860px]:order-1">
                <h1 className="font-display text-display font-semibold text-ink">
                  Gift handmade{" "}
                  <em className="italic text-accent-text">Crafts of Joy</em>{" "}
                  anonymously
                </h1>
                <p className="mt-5 max-w-[54ch] text-body md:text-body-lg text-ink-2">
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

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <Button
                    variant="primary"
                    size="lg"
                    loading={loading}
                    onClick={handleLoginClick}
                    rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    {loading ? "Redirecting..." : "Login with BITS Google"}
                  </Button>
                </div>
                <p className="mt-3 text-small text-ink-2">
                  Restricted to {ALLOWED_DOMAIN} accounts.
                </p>
              </div>
            </div>
          </Card>

          <div className="relative z-20 -mt-8 px-4">
            <NotePill
              items={[
                { icon: <CalendarDays className="h-5 w-5" />, label: "8 days: sales and distribution" },
                { icon: <Store className="h-5 w-5" />, label: "3 stalls: A, C and D Mess" },
                { icon: <HeartHandshake className="h-5 w-5" />, label: "100% SHG women made" },
              ]}
            />
          </div>
        </section>

        {/* Behind the Crafts Video Panel */}
        <section className="mx-auto max-w-card">
          <Panel padding="md" className="grid items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-accent flex flex-col items-center justify-center p-6 text-center text-white">
                <div
                  className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-paper/20 border border-paper/40"
                  aria-hidden="true"
                >
                  <Play className="h-7 w-7 fill-white text-white ml-1" />
                </div>
                <p className="font-display text-2xl font-semibold">
                  Behind the Crafts
                </p>
              </div>
            </div>
            <div className="md:col-span-6 space-y-3">
              <h2 className="font-display text-heading font-semibold text-ink">
                Made with <em className="italic text-accent-text">care</em> by hand
              </h2>
              <p className="max-w-[54ch] text-body md:text-body-lg text-ink-2">
                Watch how our SHG women artisans shape, paint, weave, and pack
                every Crafts of Joy gift by hand.
              </p>
              <p className="pt-2 flex items-center gap-2 text-small text-ink-2">
                <HeartHandshake className="h-4 w-4 text-accent-text shrink-0" aria-hidden="true" />
                <span>
                  Supporting{" "}
                  <img
                    src="/logos/samruddhi-logo-inline.png"
                    alt="Samruddhi"
                    className="mx-0.5 inline-block h-[1.15em] w-auto align-[-0.14em]"
                  />{" "}
                  SHG women, 2026 edition.
                </span>
              </p>
            </div>
          </Panel>
        </section>

        {/* Scan of Joy & How Stall Buying Works */}
        <section className="mx-auto max-w-card grid gap-8 md:grid-cols-2">
          <Panel padding="lg" className="flex flex-col">
            <h2 className="font-display text-heading font-semibold text-ink">
              Scan of <em className="italic text-accent-text">Joy</em>
            </h2>
            <p className="mt-2 max-w-[54ch] text-body text-ink-2">
              Add a personal touch to your anonymous gift. When your recipient
              scans the gift QR code and signs in with their BITS Google email,
              they unlock your surprise while your identity stays hidden.
            </p>

            <div className="mt-5 flex-1">
              <ListRow
                icon={<Music className="h-4 w-4" />}
                title="Spotify song"
                description="Dedicate a track by search or link."
              />
              <ListRow
                icon={<ImageIcon className="h-4 w-4" />}
                title="Photo"
                description="Share a memory, safely compressed."
              />
              <ListRow
                icon={<Mic className="h-4 w-4" />}
                title="Voice note"
                description="Record live or upload an audio clip."
              />
              <ListRow
                icon={<MessageSquare className="h-4 w-4" />}
                title="Short note"
                description="Write a kind anonymous message."
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t hairline-divider pt-5">
              <p className="text-small text-ink-2">
                Lost your QR code? Access it here.
              </p>
              <Link
                href="/soj"
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                Open SoJ
              </Link>
            </div>
          </Panel>

          <Panel padding="lg" className="flex flex-col">
            <h2 className="font-display text-heading font-semibold text-ink">
              How stall buying works
            </h2>
            <div className="mt-5 flex-1">
              <ListRow
                numeral={1}
                title="Visit a stall"
                description={`Visit any stall (${MESSES.join(", ")}) in person on a sales day.`}
              />
              <ListRow
                numeral={2}
                title="Choose your gifts"
                description={`Log in with your ${ALLOWED_DOMAIN} account, pick handmade gifts, and enter recipient details (or tick Gift to myself).`}
              />
              <ListRow
                numeral={3}
                title="Confirm with OTP"
                description="Enter the one-time OTP given by the stall admin (valid for 10 minutes) to confirm your order."
              />
              <ListRow
                numeral={4}
                title="Print your receipt"
                description="Your recipient receives an anonymous email telling them which stall to collect from tomorrow."
              />
            </div>
          </Panel>
        </section>
      </main>

      <Footer />

      {/* Demo / Fallback Login Modal */}
      <Modal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        maxWidth="md"
        title="BITS Goa student login"
        subtitle={`Demo Mode is active. Enter your ${ALLOWED_DOMAIN} email to continue.`}
      >
        <form onSubmit={handleDemoLoginSubmit} className="space-y-4">
          <Input
            label="Full name"
            type="text"
            placeholder="Aarav Kulkarni"
            value={demoName}
            onChange={(e) => setDemoName(e.target.value)}
            required
          />
          <Input
            label="Institutional email"
            type="email"
            placeholder="f20251103@goa.bits-pilani.ac.in"
            value={demoEmail}
            onChange={(e) => setDemoEmail(e.target.value)}
            hint="Example ID for f20251103@goa.bits-pilani.ac.in: 2025B7PS1103G."
            required
          />

          {loginError && <Alert variant="danger">{loginError}</Alert>}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            Open order form
          </Button>
        </form>
      </Modal>
    </PageBackground>
  );
}
