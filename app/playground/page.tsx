"use client";

import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Gift,
  HeartHandshake,
  Plus,
  RefreshCw,
  Search,
  Store,
  Trash2,
} from "lucide-react";
import {
  Alert,
  ArtBlob,
  Badge,
  Button,
  Card,
  Footer,
  IconButton,
  Input,
  ItemCard,
  ListRow,
  Modal,
  Navbar,
  NotePill,
  PageBackground,
  PageTheme,
  Panel,
  Select,
  Stepper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeaderCell,
  TableRow,
  Textarea,
  Toggle,
} from "@/components/ui";

const THEMES: PageTheme[] = ["rose", "teal", "lavender", "moss"];

export default function PlaygroundPage() {
  const [theme, setTheme] = useState<PageTheme>("rose");
  const [toggleOn, setToggleOn] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState(2);

  return (
    <PageBackground theme={theme}>
      <Navbar />

      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12 space-y-12">
        <div className="mx-auto max-w-card flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-display font-semibold text-ink">
              Component <em className="italic text-accent-text">playground</em>
            </h1>
            <p className="mt-1 text-body text-ink-2">
              Switch themes to inspect every shared component and state.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-full bg-paper p-1.5 shadow-panel">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`rounded-full px-4 py-2 text-small font-bold capitalize transition ${
                  theme === t ? "bg-accent text-white" : "text-ink-2 hover:text-ink"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* All 4 Themes Preview Strip */}
        <section className="mx-auto grid max-w-card gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {THEMES.map((t) => (
            <div key={t} data-page={t} className="rounded-3xl bg-desk p-4 shadow-panel">
              <div className="rounded-2xl bg-paper p-4 space-y-3">
                <p className="font-display text-subheading font-semibold capitalize text-ink">
                  {t} theme
                </p>
                <div className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-accent" title="accent" />
                  <span className="h-6 w-6 rounded-full bg-desk" title="desk" />
                  <span className="h-6 w-6 rounded-full bg-soft" title="soft" />
                  <span className="h-6 w-6 rounded-full bg-blob" title="blob" />
                  <span className="h-6 w-6 rounded-full bg-ink" title="ink" />
                </div>
                <Button size="sm" onClick={() => setTheme(t)}>
                  Preview {t}
                </Button>
              </div>
            </div>
          ))}
        </section>

        {/* Greeting Card + Fold + NotePill */}
        <div className="relative pb-10">
          <Card fold>
            <div className="grid gap-8 min-[860px]:grid-cols-2 min-[860px]:gap-12 items-center">
              <div className="min-[860px]:order-2">
                <ArtBlob variant="bouquet" />
              </div>
              <div className="min-[860px]:order-1 space-y-4">
                <h2 className="font-display text-heading font-semibold text-ink">
                  A greeting card with a <em className="italic text-accent-text">soft fold</em>
                </h2>
                <p className="text-body text-ink-2 max-w-[60ch]">
                  Cream paper with fibre texture and an inset keyline sits cleanly
                  on the coloured desk backdrop.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Button variant="primary" onClick={() => setModalOpen(true)}>
                    Open modal
                  </Button>
                  <Button variant="link" onClick={() => setStep((s) => (s % 6) + 1)}>
                    Advance step
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          <div className="relative z-20 -mt-8 px-4 sm:px-6">
            <NotePill
              items={[
                { icon: <CalendarDays className="h-5 w-5" />, label: "8 days" },
                { icon: <Store className="h-5 w-5" />, label: "3 mess stalls" },
                { icon: <HeartHandshake className="h-5 w-5" />, label: "100% handmade" },
              ]}
            />
          </div>
        </div>

        {/* Buttons, Toggles, Badges, Alerts */}
        <Card padding="md">
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="font-display text-heading font-semibold text-ink">
                Buttons and states
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary action</Button>
                <Button variant="link">Secondary link</Button>
                <Button variant="secondary">Quiet action</Button>
                <Button variant="dangerOutline" leftIcon={<Trash2 className="h-4 w-4" />}>
                  Remove item
                </Button>
                <Button variant="danger">Confirm delete</Button>
                <Button variant="success" leftIcon={<CheckCircle2 className="h-4 w-4" />}>
                  Delivered
                </Button>
                <Button variant="primary" loading>
                  Saving
                </Button>
                <Button variant="primary" disabled>
                  Disabled
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <IconButton label="Refresh">
                  <RefreshCw className="h-4 w-4" />
                </IconButton>
                <IconButton label="Add item" variant="primary">
                  <Plus className="h-4 w-4" />
                </IconButton>
                <IconButton label="Delete" variant="dangerOutline">
                  <Trash2 className="h-4 w-4" />
                </IconButton>
                <Toggle
                  checked={toggleOn}
                  onChange={setToggleOn}
                  activeLabel="Sales open"
                  inactiveLabel="Sales closed"
                />
              </div>
            </div>

            <div className="space-y-4 border-t hairline-divider pt-6">
              <h3 className="font-display text-subheading font-semibold text-ink">
                Badges and alerts
              </h3>
              <div className="flex flex-wrap gap-2">
                <Badge variant="neutral">Neutral</Badge>
                <Badge variant="accent">Accent</Badge>
                <Badge variant="soft">Soft</Badge>
                <Badge variant="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                  Delivered
                </Badge>
                <Badge variant="danger">Unavailable</Badge>
                <Badge variant="warning">Low stock</Badge>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Alert variant="info" title="Information">
                  Your recipient receives collection details anonymously.
                </Alert>
                <Alert variant="success" title="Confirmed">
                  Order saved and ready for delivery.
                </Alert>
                <Alert variant="warning" title="Expiring soon">
                  Ask the stall admin for a fresh OTP if the timer ends.
                </Alert>
                <Alert variant="danger" title="Action needed">
                  Please sign in with your campus email and try again.
                </Alert>
              </div>
            </div>
          </div>
        </Card>

        {/* ItemCards, Secondary Artwork, Forms, ListRow, Stepper, Table */}
        <section className="mx-auto max-w-card grid gap-6 md:grid-cols-3">
          <ItemCard
            illustration={<Gift className="h-9 w-9" />}
            title="Terracotta Diya Set"
            detail="Set of six hand-painted clay diyas."
            meta="₹180"
            action={<Button size="sm">Add</Button>}
          />
          <ItemCard
            illustration={<ArtBlob variant="balloons" className="h-24 w-24" />}
            title="Balloons artwork"
            detail="Theme-aware decorative illustration."
          />
          <ItemCard
            illustration={<ArtBlob variant="ribbon" className="h-24 w-24" />}
            title="Ribbon artwork"
            detail="Single soft mark over a blurred blob."
          />
        </section>

        <section className="mx-auto max-w-card grid gap-6 md:grid-cols-2">
          <Panel className="space-y-4">
            <h2 className="font-display text-subheading font-semibold text-ink">
              Form controls
            </h2>
            <Input label="Buyer name" placeholder="Aarav Kulkarni" />
            <Input
              label="Search orders"
              leftIcon={<Search className="h-4 w-4" />}
              placeholder="Name or student ID"
            />
            <Input label="Student ID" defaultValue="WRONG" error="Invalid ID. Check your campus ID format." />
            <Select label="Hostel" defaultValue="AH1">
              <option value="AH1">AH1</option>
              <option value="CH1">CH1</option>
            </Select>
            <Textarea label="Short note" rows={3} placeholder="Write a kind message..." />
          </Panel>

          <Panel className="space-y-4">
            <h2 className="font-display text-subheading font-semibold text-ink">
              Stepper and list rows
            </h2>
            <Stepper
              steps={["Buyer", "Products", "Recipient", "SoJ", "OTP", "Receipt"]}
              currentStep={step}
            />
            <div className="pt-2">
              <ListRow numeral={1} title="Visit a mess stall" description="A Mess, C Mess or D Mess during stall hours." />
              <ListRow numeral={2} title="Choose handmade gifts" description="Every piece is made by Samruddhi SHG women." />
              <ListRow numeral={3} title="Confirm with OTP" description="Get a 6-digit code from the stall admin." />
            </div>
          </Panel>
        </section>

        <section className="mx-auto max-w-card">
          <TableContainer>
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Order</TableHeaderCell>
                  <TableHeaderCell>Stall</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="text-right">Total</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono text-accent-text">COJ-1001</TableCell>
                  <TableCell>A Mess</TableCell>
                  <TableCell><Badge variant="success">Delivered</Badge></TableCell>
                  <TableCell className="text-right tabular-nums">₹320</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono text-accent-text">COJ-1002</TableCell>
                  <TableCell>C Mess</TableCell>
                  <TableCell><Badge variant="warning">Pending OTP</Badge></TableCell>
                  <TableCell className="text-right tabular-nums">₹180</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </section>
      </main>

      <Footer />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample modal"
        subtitle="Press Escape or click outside to close."
      >
        <p className="text-body text-ink-2">
          Modals use solid paper surfaces with soft shadows and no blur.
        </p>
        <div className="mt-6 flex items-center justify-end gap-4">
          <Button variant="link" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => setModalOpen(false)}>
            Confirm
          </Button>
        </div>
      </Modal>
    </PageBackground>
  );
}
