"use client";

import { useState } from "react";
import { Gift, Mail, Pencil, Power, Trash2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  Alert,
  Badge,
  Button,
  Footer,
  GlassPanel,
  IconButton,
  Input,
  ListRow,
  Modal,
  PageBackground,
  Select,
  SolidPanel,
  Stepper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Toggle,
} from "@/components/ui";
import {
  EnvelopeArt,
  FloatingBalloons,
  GiftTagArt,
  KeyArt,
  RibbonArt,
  StallArt,
  WrappedGiftArt,
} from "@/components/artwork";

export default function PlaygroundPage() {
  const [toggleOn, setToggleOn] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [bgVariant, setBgVariant] = useState<"sakura" | "festive" | "plain">("sakura");
  const [inputVal, setInputVal] = useState("");
  const [selectVal, setSelectVal] = useState("AH1");

  return (
    <PageBackground variant={bgVariant}>
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 space-y-10">
        <GlassPanel className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Badge variant="lavender">Temporary Review Page</Badge>
              <h1 className="mt-3 font-display text-4xl sm:text-5xl text-wood-900">
                Component Playground
              </h1>
              <p className="mt-2 text-sm text-wood-700">
                All shared tokens, surfaces, controls, artwork, and states.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={bgVariant === "sakura" ? "primary" : "secondary"}
                onClick={() => setBgVariant("sakura")}
              >
                Sakura BG
              </Button>
              <Button
                size="sm"
                variant={bgVariant === "festive" ? "primary" : "secondary"}
                onClick={() => setBgVariant("festive")}
              >
                Festive BG
              </Button>
              <Button
                size="sm"
                variant={bgVariant === "plain" ? "primary" : "secondary"}
                onClick={() => setBgVariant("plain")}
              >
                Admin Plain BG
              </Button>
            </div>
          </div>
        </GlassPanel>

        {/* Typography & Stepper */}
        <GlassPanel tone="form" className="p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-3xl text-wood-900">
            Stepper &amp; Buttons
          </h2>
          <Stepper
            steps={["Buyer", "Products", "Recipient", "Review", "OTP", "Receipt"]}
            currentStep={3}
          />
          <FloatingBalloons />

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary Action</Button>
            <Button variant="primary" loading>
              Loading
            </Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="dangerOutline">
              <Trash2 className="h-4 w-4" />
              Cancel Order
            </Button>
            <Button variant="danger">Confirm Delete</Button>
            <IconButton aria-label="Edit item">
              <Pencil className="h-4 w-4" />
            </IconButton>
            <Toggle
              checked={toggleOn}
              onChange={() => setToggleOn((v) => !v)}
              label={toggleOn ? "Sales: OPEN" : "Sales: CLOSED"}
              icon={<Power className="h-3.5 w-3.5" />}
            />
          </div>
        </GlassPanel>

        {/* Badges & Alerts */}
        <GlassPanel tone="form" className="p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-3xl text-wood-900">
            Badges &amp; Alerts
          </h2>
          <div className="flex flex-wrap gap-2">
            <Badge variant="neutral">Neutral</Badge>
            <Badge variant="sakura">Sakura</Badge>
            <Badge variant="lavender">Lavender</Badge>
            <Badge variant="success">Delivered</Badge>
            <Badge variant="warning">Low Stock (3 left)</Badge>
            <Badge variant="danger">Out of Stock</Badge>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Alert variant="info" title="Info">
              Anonymous gifting notice.
            </Alert>
            <Alert variant="success" title="Confirmed">
              Order placed and confirmed.
            </Alert>
            <Alert variant="warning" title="Expiring">
              OTP expires in 02:15.
            </Alert>
            <Alert variant="danger" title="Error">
              Invalid ID entered.
            </Alert>
          </div>
        </GlassPanel>

        {/* Forms & Modal */}
        <GlassPanel tone="form" className="p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-3xl text-wood-900">
            Inputs, Select &amp; Modal
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Student ID"
              placeholder="e.g. 2025B7PS1103G"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              hint="Solid white input inside frosted panel"
            />
            <Input
              label="Error State"
              defaultValue="BAD-ID"
              error="Invalid ID."
            />
            <Input
              label="Read-Only Field"
              value="f20251103@goa.bits-pilani.ac.in"
              readOnly
            />
            <Select
              label="Recipient Hostel"
              value={selectVal}
              onChange={(e) => setSelectVal(e.target.value)}
            >
              <option value="AH1">AH1</option>
              <option value="CH1">CH1</option>
              <option value="DH1">DH1</option>
            </Select>
          </div>
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Open Frosted Modal
          </Button>
        </GlassPanel>

        {/* List Rows & Artwork */}
        <div className="grid gap-6 md:grid-cols-2">
          <GlassPanel className="p-6">
            <h2 className="font-display text-2xl text-wood-900 mb-3">
              List Rows
            </h2>
            <ListRow
              icon={<StallArt />}
              title="Visit a stall"
              description="A Mess, C Mess, or D Mess on sales days."
              trailing={<Badge variant="sakura">Step 1</Badge>}
            />
            <ListRow
              icon={<RibbonArt />}
              title="Pick a handmade gift"
              description="Crafted by SHG women across Goa."
              trailing={<Badge variant="lavender">Step 2</Badge>}
            />
            <ListRow
              icon={<Gift className="h-4 w-4" />}
              title="Confirm with OTP"
              description="Valid for 10 minutes at the stall."
              trailing={<Badge variant="success">Step 3</Badge>}
            />
          </GlassPanel>

          <SolidPanel className="p-6">
            <h2 className="font-display text-2xl text-wood-900 mb-4">
              SolidPanel (Admin) &amp; Illustrations
            </h2>
            <div className="flex flex-wrap items-center gap-5 py-2">
              <div className="flex flex-col items-center gap-1 text-xs text-wood-700">
                <GiftTagArt />
                <span>Login</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-xs text-wood-700">
                <KeyArt />
                <span>OTP</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-xs text-wood-700">
                <WrappedGiftArt />
                <span>Thank You</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-xs text-wood-700">
                <EnvelopeArt />
                <span>Email</span>
              </div>
            </div>
          </SolidPanel>
        </div>

        {/* Table */}
        <SolidPanel className="p-6 space-y-4">
          <h2 className="font-display text-2xl text-wood-900">
            Admin Table Sample
          </h2>
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Order</TableHeaderCell>
                <TableHeaderCell>Recipient</TableHeaderCell>
                <TableHeaderCell>Stall</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell className="font-mono text-xs">COJ-10421</TableCell>
                <TableCell>Meera Nair</TableCell>
                <TableCell>A Mess</TableCell>
                <TableCell>
                  <Badge variant="success">Delivered</Badge>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-mono text-xs">COJ-10422</TableCell>
                <TableCell>Aarav Kulkarni</TableCell>
                <TableCell>D Mess</TableCell>
                <TableCell>
                  <Badge variant="danger">Not Delivered</Badge>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </SolidPanel>
      </main>

      <Footer />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Modal"
        subtitle="Uses GlassPanel (form tone) on buyer pages and SolidPanel on admin."
      >
        <div className="space-y-4">
          <Input label="Example Field" placeholder="Type here..." />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              <Mail className="h-4 w-4" />
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
    </PageBackground>
  );
}
