"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Clock, KeyRound, RefreshCw } from "lucide-react";
import { Badge, Button, Card, Panel } from "@/components/ui";
import { AdminShell } from "@/components/AdminShell";
import { formatINR, MESSES } from "@/lib/constants";
import { MessName, Order } from "@/lib/types";

type OtpTab = "ALL" | MessName;

const OTP_TABS: { key: OtpTab; label: string }[] = [
  { key: "ALL", label: "All OTPs" },
  { key: "A Mess", label: "A Mess" },
  { key: "C Mess", label: "C Mess" },
  { key: "D Mess", label: "D Mess" },
];

function getMessBadgeVariant(mess: MessName): "accent" | "soft" | "neutral" {
  if (mess === "A Mess") return "soft";
  if (mess === "C Mess") return "neutral";
  return "soft";
}

function OtpContent() {
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<OtpTab>("ALL");
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());

  const loadOtps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/otp", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setPendingOrders(data.pendingOrders || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOtps();
    const poll = setInterval(loadOtps, 5000);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [loadOtps]);

  const tabCounts = useMemo(() => {
    const counts: Record<OtpTab, number> = {
      ALL: pendingOrders.length,
      "A Mess": 0,
      "C Mess": 0,
      "D Mess": 0,
    };
    for (const o of pendingOrders) {
      if (o.mess in counts) counts[o.mess] += 1;
    }
    return counts;
  }, [pendingOrders]);

  const groupedByMess = useMemo(() => {
    const messesToShow: MessName[] = activeTab === "ALL" ? [...MESSES] : [activeTab];
    return messesToShow.map((mess) => ({
      mess,
      orders: pendingOrders.filter((o) => o.mess === mess),
    }));
  }, [pendingOrders, activeTab]);

  const visibleOrdersCount = useMemo(
    () =>
      activeTab === "ALL"
        ? pendingOrders.length
        : pendingOrders.filter((o) => o.mess === activeTab).length,
    [pendingOrders, activeTab]
  );

  function getRemainingSec(iso: string): number {
    return Math.max(0, Math.floor((new Date(iso).getTime() - now) / 1000));
  }

  function formatRemaining(iso: string): string {
    const sec = getRemainingSec(iso);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  return (
    <Card padding="lg" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-heading font-semibold text-ink">
            Live stall OTPs
          </h1>
          <p className="mt-1 text-body text-ink-2">
            Refreshes every 5 seconds. Give the matching 6-digit OTP to the
            buyer standing at the stall.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={loadOtps}
          disabled={loading}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {OTP_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full px-4 text-small font-bold transition ${
                active
                  ? "bg-accent text-white shadow-accent"
                  : "bg-soft text-ink hover:bg-blob/60"
              }`}
            >
              {tab.label}
              <span className="tabular-nums">{tabCounts[tab.key]}</span>
            </button>
          );
        })}
      </div>

      {visibleOrdersCount === 0 ? (
        <Panel padding="lg" className="text-center border border-ink/10 shadow-none bg-soft/35 space-y-2">
          <KeyRound className="mx-auto h-9 w-9 text-accent-text" aria-hidden="true" />
          <p className="font-display text-2xl font-semibold text-ink">
            {activeTab === "ALL"
              ? "No orders waiting for OTP"
              : `No orders waiting for OTP at ${activeTab}`}
          </p>
          <p className="text-small text-ink-2">
            When a buyer places an order, their OTP appears here.
          </p>
        </Panel>
      ) : (
        <div className="space-y-8">
          {groupedByMess
            .filter((group) => activeTab !== "ALL" || group.orders.length > 0)
            .map((group) => (
              <section key={group.mess} className="space-y-4">
                <div className="flex items-center gap-3 border-b hairline-divider pb-2">
                  <h2 className="font-display text-subheading font-semibold text-ink">
                    {group.mess}
                  </h2>
                  <span className="text-small text-ink-2">
                    {group.orders.length} pending {group.orders.length === 1 ? "OTP" : "OTPs"}
                  </span>
                </div>

                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {group.orders.map((order) => {
                    const secLeft = getRemainingSec(order.otp_expires_at);
                    return (
                      <Panel key={order.id} padding="md" className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant={getMessBadgeVariant(order.mess)}>
                            {order.mess}
                          </Badge>
                          <Badge
                            variant={secLeft <= 120 ? "warning" : "neutral"}
                            icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}
                            className="tabular-nums"
                          >
                            {formatRemaining(order.otp_expires_at)}
                          </Badge>
                        </div>

                        <div className="rounded-2xl bg-soft px-3 py-5 text-center">
                          <p className="text-small font-semibold text-ink-2">
                            Order OTP
                          </p>
                          <p className="mt-1 font-mono text-3xl sm:text-4xl font-bold tracking-[0.16em] text-accent-text">
                            {order.otp_code}
                          </p>
                        </div>

                        <div className="space-y-1 text-small text-ink-2">
                          <p>Order: <strong className="text-ink">{order.order_code}</strong></p>
                          <p>Buyer: <strong className="text-ink">{order.buyer_name}</strong> ({order.buyer_id})</p>
                          <p>Total: <strong className="text-ink tabular-nums">{formatINR(order.subtotal)}</strong></p>
                        </div>
                      </Panel>
                    );
                  })}
                </div>
              </section>
            ))}
        </div>
      )}
    </Card>
  );
}

export default function AdminOtpPage() {
  return (
    <AdminShell>
      <OtpContent />
    </AdminShell>
  );
}
