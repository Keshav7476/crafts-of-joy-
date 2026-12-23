"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Badge, Button, SolidPanel } from "@/components/ui";
import { KeyArt } from "@/components/artwork";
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-wood-900">
            Live Stall OTPs
          </h1>
          <p className="text-sm text-wood-700">
            Auto-refreshes every 5 seconds. Give the matching 6-digit OTP to the
            buyer standing at the stall.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadOtps} loading={loading}>
          {!loading && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          Refresh
        </Button>
      </div>

      {pendingOrders.length === 0 ? (
        <SolidPanel className="p-12 text-center">
          <div className="mx-auto mb-3 flex justify-center">
            <KeyArt className="h-12 w-12" />
          </div>
          <p className="font-display text-2xl text-wood-900">
            No orders waiting for OTP
          </p>
          <p className="mt-1 text-sm text-wood-700">
            When a buyer clicks &ldquo;Confirm and place order&rdquo;, their OTP
            will appear right here.
          </p>
        </SolidPanel>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {pendingOrders.map((order) => {
            const secLeft = getSecondsLeft(order.otp_expires_at);
            return (
              <SolidPanel key={order.id} className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="sakura">{order.mess}</Badge>
                    <Badge variant={secLeft <= 120 ? "warning" : "lavender"}>
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {formatRemaining(secLeft)}
                    </Badge>
                  </div>

                  <div className="my-5 rounded-2xl bg-white border border-wood-200 py-5 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-wood-700">
                      Order OTP
                    </p>
                    <p className="mt-1 font-mono text-4xl font-semibold tracking-[0.2em] text-sakura-600">
                      {order.otp_code}
                    </p>
                  </div>

                  <div className="space-y-1 text-xs text-wood-700">
                    <p>
                      Order:{" "}
                      <strong className="font-mono text-wood-900">
                        {order.order_code}
                      </strong>
                    </p>
                    <p>
                      Buyer:{" "}
                      <strong className="text-wood-900">{order.buyer_name}</strong>{" "}
                      ({order.buyer_id})
                    </p>
                    <p>
                      Total:{" "}
                      <strong className="text-wood-900">
                        {formatINR(order.subtotal)}
                      </strong>
                    </p>
                  </div>
                </div>
              </SolidPanel>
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
