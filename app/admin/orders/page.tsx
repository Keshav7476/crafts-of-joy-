"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Copy,
  FileSpreadsheet,
  Link2,
  Receipt,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { JogwSpinner } from "@/components/JogwLoader";
import { ReceiptView } from "@/components/ReceiptView";
import { formatDateTime, formatINR, getMessFromHostel } from "@/lib/constants";
import { MessName, Order } from "@/lib/types";

type OrdersTab = "ALL" | MessName;

const ORDER_TABS: { key: OrdersTab; label: string }[] = [
  { key: "ALL", label: "All Orders" },
  { key: "A Mess", label: "A Mess Orders" },
  { key: "C Mess", label: "C Mess Orders" },
  { key: "D Mess", label: "D Mess Orders" },
];

function getAssignedMess(order: Order): MessName {
  return order.mess || getMessFromHostel(order.recipient_hostel);
}

function getMessBadgeClass(mess: MessName): string {
  if (mess === "A Mess") return "bg-amber-100 text-amber-900 border-amber-200";
  if (mess === "C Mess") return "bg-sky-100 text-sky-900 border-sky-200";
  return "bg-emerald-100 text-emerald-900 border-emerald-200";
}

function OrdersContent() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<OrdersTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [excelFeedToken, setExcelFeedToken] = useState("");
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [copiedFeed, setCopiedFeed] = useState<"all" | "buyer" | "script" | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [stockWarningModal, setStockWarningModal] = useState<{
    orderCode: string;
    mess: string;
    message: string;
  } | null>(null);
  const [error, setError] = useState("");

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== "Cancelled"),
    [orders]
  );

  const tabCounts = useMemo(() => {
    const counts: Record<OrdersTab, number> = {
      ALL: activeOrders.length,
      "A Mess": 0,
      "C Mess": 0,
      "D Mess": 0,
    };
    for (const o of activeOrders) {
      counts[getAssignedMess(o)] += 1;
    }
    return counts;
  }, [activeOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeOrders.filter((o) => {
      if (activeTab !== "ALL" && getAssignedMess(o) !== activeTab) {
        return false;
      }
      if (!q) return true;
      return (
        (o.recipient_name || "").toLowerCase().includes(q) ||
        (o.recipient_id || "").toLowerCase().includes(q)
      );
    });
  }, [activeOrders, activeTab, searchQuery]);

  const deliverySummary = useMemo(() => {
    let deliveredProducts = 0;
    let notDeliveredProducts = 0;
    for (const o of activeOrders) {
      if (activeTab !== "ALL" && getAssignedMess(o) !== activeTab) continue;
      const qty = (o.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
      if (o.status === "Delivered") {
        deliveredProducts += qty;
      } else if (o.status === "Placed") {
        notDeliveredProducts += qty;
      }
    }
    return { deliveredProducts, notDeliveredProducts };
  }, [activeOrders, activeTab]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setOrders(data.orders || []);
      setExcelFeedToken(data.excelFeedToken || "");
    } catch {
      setError("Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function toggleDelivered(order: Order) {
    setBusyId(order.id);
    setError("");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          delivered: order.status !== "Delivered",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const message = data.error || "Could not update delivery status.";
        setError(message);
        if (order.status !== "Delivered") {
          setStockWarningModal({
            orderCode: order.order_code,
            mess: getAssignedMess(order),
            message,
          });
        }
        return;
      }
      await loadOrders();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-earth-900">
            Orders
          </h1>
          <p className="text-sm text-earth-600">
            Toggle delivered (green = delivered, red = not delivered) to finalize
            inventory deduction.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://docs.google.com/spreadsheets/d/1-DnQQMRAau2hFa-jAlB6Q0oLBSk3irLHXpt5YZZ3hxo/edit?usp=sharing"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary text-xs py-2"
            title="Open live Google Spreadsheet"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Open Excel Sheet
          </a>
          <button
            type="button"
            onClick={() => setShowExcelModal(true)}
            className="btn-secondary text-xs py-2"
            title="Get live Excel / Google Sheets feed URLs"
          >
            <Link2 className="h-3.5 w-3.5" />
            Link to Excel
          </button>
          <button
            type="button"
            onClick={loadOrders}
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
      </div>

      {error && (
        <div className="no-print rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Delivered & Not Delivered Summary */}
      <div className="no-print grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
            Delivered ({activeTab === "ALL" ? "All" : activeTab})
          </p>
          <p className="mt-0.5 text-2xl font-bold text-emerald-900">
            {deliverySummary.deliveredProducts}
          </p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-red-800">
            Not Delivered ({activeTab === "ALL" ? "All" : activeTab})
          </p>
          <p className="mt-0.5 text-2xl font-bold text-red-900">
            {deliverySummary.notDeliveredProducts}
          </p>
        </div>
      </div>

      {/* Search Bar & Mess-Based Tabs */}
      <div className="no-print flex flex-col gap-3 rounded-2xl border border-earth-200 bg-white p-3.5 sm:p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
          {ORDER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-3.5 py-2 text-xs font-semibold border transition ${
                  active
                    ? "bg-terracotta-600 border-terracotta-600 text-white shadow-sm"
                    : "bg-cream border-earth-200 text-earth-700 hover:bg-earth-100"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-white text-earth-700"
                  }`}
                >
                  {tabCounts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by recipient name or ID..."
            className="input-field pl-10 pr-8 py-2 text-xs"
            aria-label="Search orders by recipient name or ID"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-earth-600 hover:bg-earth-100"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile Stacked Order Cards (no sideways scrolling) */}
      <div className="no-print space-y-3 md:hidden">
        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-earth-200 bg-white px-4 py-10 text-center text-sm text-earth-600 shadow-sm">
            {orders.length === 0
              ? "No orders yet. Once buyers place orders, they will appear here."
              : `No matching orders found${
                  activeTab !== "ALL" ? ` in ${activeTab} Orders` : ""
                }${searchQuery ? ` for "${searchQuery}"` : ""}.`}
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isDelivered = order.status === "Delivered";
            const isCancelled = order.status === "Cancelled";
            const isPendingOtp = order.status === "Pending OTP";
            const assignedMess = getAssignedMess(order);

            return (
              <div
                key={order.id}
                className={`overflow-hidden rounded-2xl border p-4 shadow-sm space-y-3 ${
                  isDelivered
                    ? "border-emerald-200 bg-emerald-50/40"
                    : isCancelled
                    ? "border-earth-200 bg-earth-100/50 opacity-75"
                    : "border-earth-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-terracotta-700">
                      {order.order_code}
                    </p>
                    <p className="text-xs font-semibold text-earth-900">
                      {formatINR(order.subtotal)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getMessBadgeClass(
                      assignedMess
                    )}`}
                  >
                    {assignedMess}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-earth-600">
                      Sender
                    </p>
                    <p className="font-semibold text-earth-900 break-words">
                      {order.buyer_name}
                    </p>
                    <p className="font-mono text-[10px] text-earth-600 break-all">
                      {order.buyer_id}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-earth-600">
                      Recipient
                    </p>
                    {order.is_self_gift ? (
                      <span className="mt-0.5 inline-flex rounded-full bg-saffron-100 px-2 py-0.5 text-[10px] font-semibold text-terracotta-800">
                        Self (At Stall)
                      </span>
                    ) : (
                      <>
                        <p className="font-semibold text-earth-900 break-words">
                          {order.recipient_name}
                        </p>
                        <p className="text-[10px] text-earth-700">
                          Hostel: <strong>{order.recipient_hostel}</strong>
                        </p>
                        <p className="font-mono text-[10px] text-earth-600 break-all">
                          {order.recipient_id}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-earth-100 bg-cream/60 px-3 py-2 text-xs text-earth-800 space-y-1">
                  <p className="break-words leading-relaxed">
                    {order.items
                      .map((i) => `${i.quantity}× ${i.name}`)
                      .join(", ")}
                    {order.soj_enabled && (
                      <>
                        {", "}
                        <span className="inline-flex items-center rounded-md bg-terracotta-100 border border-terracotta-200 px-1.5 py-0.5 text-[10px] font-bold text-terracotta-800 align-baseline">
                          SoJ
                          {order.soj_status && order.soj_status !== "none"
                            ? ` · ${order.soj_status}`
                            : ""}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-[10px] text-earth-600">
                    {formatDateTime(order.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  {isPendingOtp ? (
                    <span className="flex-1 inline-flex items-center justify-center rounded-full bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800">
                      Pending OTP
                    </span>
                  ) : isCancelled ? (
                    <span className="flex-1 inline-flex items-center justify-center rounded-full bg-earth-200 px-3 py-2 text-xs font-semibold text-earth-700">
                      Cancelled
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => toggleDelivered(order)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-white shadow-sm transition ${
                        isDelivered
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-red-600 hover:bg-red-700"
                      }`}
                    >
                      <span className="h-2 w-2 rounded-full bg-white/90" />
                      {isDelivered ? "Delivered" : "Not Delivered"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReceiptOrder(order)}
                    className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-earth-200 bg-white px-3 py-2 text-xs font-semibold text-earth-700 hover:bg-earth-100"
                    title="View stored receipt"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    Receipt
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Orders Table */}
      <div className="no-print hidden md:block overflow-x-auto rounded-2xl border border-earth-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-earth-200 bg-earth-100/70 text-xs font-semibold uppercase tracking-wider text-earth-700">
            <tr>
              <th className="px-4 py-3.5">Order</th>
              <th className="px-4 py-3.5">Sender Name</th>
              <th className="px-4 py-3.5">Recipient Name</th>
              <th className="px-4 py-3.5">Hostel</th>
              <th className="px-4 py-3.5">Items</th>
              <th className="px-4 py-3.5">Date & Time</th>
              <th className="px-4 py-3.5">Assigned Mess</th>
              <th className="px-4 py-3.5 text-center">Delivered</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-earth-100">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-earth-600">
                  {orders.length === 0
                    ? "No orders yet. Once buyers place orders, they will appear here."
                    : `No matching orders found${
                        activeTab !== "ALL" ? ` in ${activeTab} Orders` : ""
                      }${searchQuery ? ` for "${searchQuery}"` : ""}.`}
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => {
                const isDelivered = order.status === "Delivered";
                const isCancelled = order.status === "Cancelled";
                const isPendingOtp = order.status === "Pending OTP";
                const assignedMess = getAssignedMess(order);

                return (
                  <tr
                    key={order.id}
                    className={
                      isDelivered
                        ? "bg-emerald-50/40"
                        : isCancelled
                        ? "bg-earth-100/50 opacity-70"
                        : ""
                    }
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-terracotta-700 whitespace-nowrap">
                      {order.order_code}
                      <p className="text-[11px] font-sans font-normal text-earth-600">
                        {formatINR(order.subtotal)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-earth-900">
                        {order.buyer_name}
                      </p>
                      <p className="text-[11px] text-earth-600 font-mono">
                        {order.buyer_id}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {order.is_self_gift ? (
                        <span className="rounded-full bg-saffron-100 px-2 py-0.5 text-[11px] font-semibold text-terracotta-800">
                          Self (At Stall)
                        </span>
                      ) : (
                        <>
                          <p className="font-medium text-earth-900">
                            {order.recipient_name}
                          </p>
                          <p className="text-[11px] text-earth-600 font-mono">
                            {order.recipient_id}
                          </p>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-earth-800">
                      {order.is_self_gift ? "—" : order.recipient_hostel}
                    </td>
                    <td className="px-4 py-3 text-xs text-earth-700 min-w-[190px]">
                      <div className="leading-relaxed">
                        {order.items
                          .map((i) => `${i.quantity}× ${i.name}`)
                          .join(", ")}
                        {order.soj_enabled && (
                          <>
                            {", "}
                            <span className="inline-flex items-center rounded-md bg-terracotta-100 border border-terracotta-200 px-1.5 py-0.5 text-[10px] font-bold text-terracotta-800">
                              SoJ
                              {order.soj_status && order.soj_status !== "none"
                                ? ` · ${order.soj_status}`
                                : ""}
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-earth-600 whitespace-nowrap">
                      {formatDateTime(order.created_at)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getMessBadgeClass(
                          assignedMess
                        )}`}
                      >
                        {assignedMess}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isPendingOtp ? (
                        <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                          Pending OTP
                        </span>
                      ) : isCancelled ? (
                        <span className="inline-flex rounded-full bg-earth-200 px-2.5 py-1 text-[11px] font-semibold text-earth-700">
                          Cancelled
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => toggleDelivered(order)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white shadow-sm transition ${
                            isDelivered
                              ? "bg-emerald-600 hover:bg-emerald-700"
                              : "bg-red-600 hover:bg-red-700"
                          }`}
                        >
                          <span className="h-2 w-2 rounded-full bg-white/90" />
                          {isDelivered ? "Delivered" : "Not Delivered"}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(order)}
                          className="rounded-lg border border-earth-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-earth-700 hover:bg-earth-100"
                          title="View stored receipt"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Stored Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-earth-900/50 p-3 sm:p-6 backdrop-blur-sm overflow-y-auto">
          <div className="relative my-auto w-full max-w-2xl">
            <div className="no-print mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-earth-800 shadow-md border border-earth-200 hover:bg-earth-100"
              >
                <X className="h-3.5 w-3.5" />
                Close
              </button>
            </div>
            <ReceiptView order={receiptOrder} showPrintButton />
          </div>
        </div>
      )}

      {/* Link to Microsoft Excel Modal */}
      {showExcelModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-earth-900/50 p-3 sm:p-6 backdrop-blur-sm overflow-y-auto">
          <div className="my-auto w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-earth-200 bg-white p-4 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-earth-900">
                  Link Live Orders to Microsoft Excel
                </h3>
                <p className="mt-1 text-xs text-earth-600">
                  Use these two URLs in Excel (<strong>Data → From Web</strong>)
                  to keep both sheets synced live.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExcelModal(false)}
                className="rounded-lg p-1 text-earth-600 hover:bg-earth-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(["all", "buyer"] as const).map((kind) => {
              const origin =
                typeof window !== "undefined" ? window.location.origin : "";
              const url = `${origin}/api/admin/orders/feed?sheet=${kind}&token=${excelFeedToken}`;
              return (
                <div
                  key={kind}
                  className="rounded-xl border border-earth-200 bg-cream p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-earth-900">
                      {kind === "all"
                        ? "Sheet 1: All Details (Buyer + Recipient + Status)"
                        : "Sheet 2: Buyer Only (Name, ID, Email, Products, ₹, Status)"}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(url);
                        setCopiedFeed(kind);
                        setTimeout(() => setCopiedFeed(null), 2000);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-earth-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-earth-800 hover:bg-earth-100"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedFeed === kind ? "Copied!" : "Copy URL"}
                    </button>
                  </div>
                  <p className="break-all font-mono text-[11px] text-earth-700 bg-white rounded-lg border border-earth-200 px-2.5 py-1.5">
                    {url}
                  </p>
                </div>
              );
            })}

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 space-y-1">
              <p className="font-semibold">
                Green = Delivered · Red = Undelivered (in Excel / Google Sheets):
              </p>
              <p>
                Select all rows → <strong>Conditional Formatting → Custom formula</strong>:
              </p>
              <p className="font-mono text-[11px]">
                • Delivered (Green): <code>=$O2=&quot;Delivered&quot;</code> (Sheet 1) / <code>=$I2=&quot;Delivered&quot;</code> (Sheet 2)
              </p>
              <p className="font-mono text-[11px]">
                • Undelivered (Red): <code>=$O2=&quot;Undelivered&quot;</code> (Sheet 1) / <code>=$I2=&quot;Undelivered&quot;</code> (Sheet 2)
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold">
                  Google Sheets Note: <code>=IMPORTDATA</code> caches for ~1 hour!
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    const origin =
                      typeof window !== "undefined" ? window.location.origin : "";
                    const script = `function syncCraftsOfJoy() {\n  var ss = SpreadsheetApp.getActiveSpreadsheet();\n  var feeds = [\n    { name: "All Details", url: "${origin}/api/admin/orders/feed?sheet=all&token=${excelFeedToken}" },\n    { name: "Buyer Only", url: "${origin}/api/admin/orders/feed?sheet=buyer&token=${excelFeedToken}" }\n  ];\n  feeds.forEach(function(f) {\n    var sheet = ss.getSheetByName(f.name) || ss.insertSheet(f.name);\n    var csv = UrlFetchApp.fetch(f.url, { muteHttpExceptions: true }).getContentText();\n    var rows = Utilities.parseCsv(csv);\n    sheet.clearContents();\n    if (rows.length > 0) {\n      sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);\n    }\n  });\n}`;
                    await navigator.clipboard.writeText(script);
                    setCopiedFeed("script");
                    setTimeout(() => setCopiedFeed(null), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <Copy className="h-3 w-3" />
                  {copiedFeed === "script" ? "Copied Script!" : "Copy Apps Script (1-Min Sync)"}
                </button>
              </div>
              <p className="text-[11px]">
                For 1-minute auto-refresh in Google Sheets without Service Account keys: open{" "}
                <strong>Extensions → Apps Script</strong>, paste the copied script, save, and add a{" "}
                <strong>1-minute time trigger</strong> for <code>syncCraftsOfJoy</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Out-of-Stock / Delivery Blocked Popup */}
      {stockWarningModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delivery-warning-title"
          onClick={() => setStockWarningModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="delivery-warning-title"
                  className="font-display text-lg font-bold text-earth-900"
                >
                  Delivery Blocked
                </h2>
                <p className="mt-0.5 text-xs font-medium text-earth-600">
                  Order <span className="font-mono font-semibold">{stockWarningModal.orderCode}</span> · {stockWarningModal.mess}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStockWarningModal(null)}
                className="rounded-lg p-1 text-earth-600 hover:bg-earth-100"
                aria-label="Close warning popup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {stockWarningModal.message}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <Link
                href="/admin/inventory"
                className="btn-secondary text-xs py-2"
                onClick={() => setStockWarningModal(null)}
              >
                Go to Inventory
              </Link>
              <button
                type="button"
                onClick={() => setStockWarningModal(null)}
                className="btn-primary text-xs py-2"
              >
                OK, Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <AdminShell>
      <OrdersContent />
    </AdminShell>
  );
}
