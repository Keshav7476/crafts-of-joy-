"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Clock, KeyRound, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { JogwSpinner } from "@/components/JogwLoader";
import { formatINR, MESSES } from "@/lib/constants";
import { MessName, Order } from "@/lib/types";

type OtpTab = "ALL" | MessName;

const OTP_TABS: { key: OtpTab; label: string }[] = [
  { key: "ALL", label: "All OTPs" },
  { key: "A Mess", label: "A Mess" },
  { key: "C Mess", label: "C Mess" },
  { key: "D Mess", label: "D Mess" },
];

function getMessBadgeClass(mess: MessName): string {
  if (mess === "A Mess") return "bg-amber-100 text-amber-900 border border-amber-200";
  if (mess === "C Mess") return "bg-sky-100 text-sky-900 border border-sky-200";
  return "bg-emerald-100 text-emerald-900 border border-emerald-200";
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
          {loading ? (
            <JogwSpinner size="xs" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Refresh
        </button>
      </div>

      {/* Mess Filter Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-earth-200 bg-white p-2.5 shadow-sm sm:flex sm:flex-wrap sm:items-center sm:p-3">
        {OTP_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold border transition ${
                active
                  ? "bg-terracotta-600 border-terracotta-600 text-white shadow-sm"
                  : "bg-cream border-earth-200 text-earth-700 hover:bg-earth-100"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  active ? "bg-white/20 text-white" : "bg-white text-earth-700"
                }`}
              >
                {tabCounts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {visibleOrdersCount === 0 ? (
        <div className="rounded-2xl border border-earth-200 bg-white p-12 text-center shadow-sm">
          <KeyRound className="mx-auto mb-3 h-10 w-10 text-earth-600/50" />
          <p className="font-display text-lg font-bold text-earth-900">
            {activeTab === "ALL"
              ? "No orders waiting for OTP"
              : `No orders waiting for OTP at ${activeTab}`}
          </p>
          <p className="mt-1 text-sm text-earth-600">
            When a buyer clicks &ldquo;Confirm and place order&rdquo;, their OTP
            will appear right here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByMess
            .filter((group) => activeTab !== "ALL" || group.orders.length > 0)
            .map((group) => (
              <section key={group.mess} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${getMessBadgeClass(
                      group.mess
                    )}`}
                  >
                    {group.mess}
                  </span>
                  <span className="text-xs font-medium text-earth-600">
                    {group.orders.length} pending{" "}
                    {group.orders.length === 1 ? "OTP" : "OTPs"}
                  </span>
                </div>

                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {group.orders.map((order) => (
                    <div
                      key={order.id}
                      className="min-w-0 overflow-hidden rounded-2xl border-2 border-terracotta-200 bg-white p-4 sm:p-6 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getMessBadgeClass(
                              order.mess
                            )}`}
                          >
                            {order.mess}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            <Clock className="h-3 w-3" />
                            {getRemaining(order.otp_expires_at)}
                          </span>
                        </div>

                        <div className="my-4 sm:my-5 rounded-2xl bg-cream border border-earth-200 px-2 py-4 sm:py-5 text-center">
                          <p className="text-[11px] font-semibold uppercase tracking-widest text-earth-600">
                            Order OTP
                          </p>
                          <p className="mt-1 font-mono text-3xl sm:text-4xl font-extrabold tracking-[0.14em] sm:tracking-[0.2em] text-terracotta-700">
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
              </section>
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
