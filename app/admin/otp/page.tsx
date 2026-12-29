"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, KeyRound, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Badge, Button, Panel } from "@/components/ui";
import { formatINR } from "@/lib/constants";
import { Order } from "@/lib/types";

function OtpContent() {
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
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

  function getSecondsLeft(iso: string): number {
    return Math.max(0, Math.floor((new Date(iso).getTime() - now) / 1000));
  }

  function formatRemaining(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-heading font-semibold text-ink">
            Live stall OTPs
          </h1>
          <p className="mt-1 text-body text-ink-2">
            Refreshes every 5 seconds. Read the matching 6 digit OTP to the
            buyer standing at the stall.
          </p>
        </div>
        <Button variant="quiet" onClick={loadOtps} loading={loading}>
          {!loading && (
            <RefreshCw className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
          )}
          Refresh
        </Button>
      </div>

      {pendingOrders.length === 0 ? (
        <Panel className="space-y-3 p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soft text-accent-text">
            <KeyRound className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
          </div>
          <p className="font-display text-subheading font-semibold text-ink">
            No orders waiting for OTP
          </p>
          <p className="text-body text-ink-2">
            When a buyer places an order, their live code appears right here.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {pendingOrders.map((order) => {
            const secLeft = getSecondsLeft(order.otp_expires_at);
            return (
              <Panel
                key={order.id}
                className="flex flex-col justify-between gap-6 p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="soft">{order.mess}</Badge>
                    <Badge variant={secLeft <= 120 ? "warning" : "neutral"}>
                      <Clock className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                      {formatRemaining(secLeft)}
                    </Badge>
                  </div>

                  <div className="rounded-2xl bg-soft py-6 text-center">
                    <p className="text-small text-ink-2">Order OTP</p>
                    <p className="mt-1 font-display text-heading font-bold tracking-[0.2em] text-accent-text">
                      {order.otp_code}
                    </p>
                  </div>

                  <div className="space-y-1 border-t border-ink/[0.16] pt-4 text-small text-ink-2">
                    <p>
                      Order:{" "}
                      <strong className="text-ink">{order.order_code}</strong>
                    </p>
                    <p>
                      Buyer:{" "}
                      <strong className="text-ink">{order.buyer_name}</strong> (
                      {order.buyer_id})
                    </p>
                    <p>
                      Total:{" "}
                      <strong className="text-ink">
                        {formatINR(order.subtotal)}
                      </strong>
                    </p>
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminOtpPage() {
  return (
    <AdminShell>
      <OtpContent />
    </AdminShell>
  );
}
