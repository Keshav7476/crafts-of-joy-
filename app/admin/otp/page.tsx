"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, KeyRound, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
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

  function getRemaining(iso: string): string {
    const sec = Math.max(0, Math.floor((new Date(iso).getTime() - now) / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-earth-900">
            Live Stall OTPs
          </h1>
          <p className="text-sm text-earth-600">
            Auto-refreshes every 5 seconds. Give the matching 6-digit OTP to the
            buyer standing at the stall.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOtps}
          className="btn-secondary text-xs py-2"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {pendingOrders.length === 0 ? (
        <div className="rounded-2xl border border-earth-200 bg-white p-12 text-center shadow-sm">
          <KeyRound className="mx-auto mb-3 h-10 w-10 text-earth-600/50" />
          <p className="font-display text-lg font-bold text-earth-900">
            No orders waiting for OTP
          </p>
          <p className="mt-1 text-sm text-earth-600">
            When a buyer clicks &ldquo;Confirm and place order&rdquo;, their OTP
            will appear right here.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {pendingOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border-2 border-terracotta-200 bg-white p-6 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-terracotta-100 px-2.5 py-0.5 text-xs font-bold text-terracotta-800">
                    {order.mess}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    <Clock className="h-3 w-3" />
                    {getRemaining(order.otp_expires_at)}
                  </span>
                </div>

                <div className="my-5 rounded-2xl bg-cream border border-earth-200 py-5 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-earth-600">
                    Order OTP
                  </p>
                  <p className="mt-1 font-mono text-4xl font-extrabold tracking-[0.2em] text-terracotta-700">
                    {order.otp_code}
                  </p>
                </div>

                <div className="space-y-1 text-xs text-earth-700">
                  <p>
                    <span className="text-earth-600">Order:</span>{" "}
                    <strong className="font-mono">{order.order_code}</strong>
                  </p>
                  <p>
                    <span className="text-earth-600">Buyer:</span>{" "}
                    <strong>{order.buyer_name}</strong> ({order.buyer_id})
                  </p>
                  <p>
                    <span className="text-earth-600">Total:</span>{" "}
                    <strong>{formatINR(order.subtotal)}</strong>
                  </p>
                </div>
              </div>
            </div>
          ))}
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
