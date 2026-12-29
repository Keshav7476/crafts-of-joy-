"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Link2,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ReceiptView } from "@/components/ReceiptView";
import {
  Alert,
  Badge,
  Button,
  IconButton,
  Input,
  Modal,
  Panel,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui";
import { formatDateTime, formatINR, getMessFromHostel } from "@/lib/constants";
import { MessName, Order } from "@/lib/types";

type OrdersTab = "ALL" | MessName;

const ORDER_TABS: { key: OrdersTab; label: string }[] = [
  { key: "ALL", label: "All orders" },
  { key: "A Mess", label: "A Mess" },
  { key: "C Mess", label: "C Mess" },
  { key: "D Mess", label: "D Mess" },
];

function getAssignedMess(order: Order): MessName {
  return order.mess || getMessFromHostel(order.recipient_hostel);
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
  const [confirmRemoveOrder, setConfirmRemoveOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== "Cancelled"),
    [orders]
  );

  const cancelledOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (o.status !== "Cancelled") return false;
      if (activeTab !== "ALL" && getAssignedMess(o) !== activeTab) {
        return false;
      }
      if (!q) return true;
      return (o.recipient_name || "").toLowerCase().includes(q);
    });
  }, [orders, activeTab, searchQuery]);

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
      return (o.recipient_name || "").toLowerCase().includes(q);
    });
  }, [activeOrders, activeTab, searchQuery]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setOrders(data.orders || []);
      setExcelFeedToken(data.excelFeedToken || "");
    } catch {
      setError("Could not load orders. Refresh to try again.");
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
        setError(data.error || "Could not update delivery status.");
        return;
      }
      await loadOrders();
    } finally {
      setBusyId(null);
    }
  }

  async function cancelOrder(order: Order) {
    if (!confirm(`Cancel order ${order.order_code} and release reserved stock?`)) {
      return;
    }
    setBusyId(order.id);
    setError("");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not cancel order.");
        return;
      }
      await loadOrders();
    } finally {
      setBusyId(null);
    }
  }

  async function executeRemoveOrder(order: Order) {
    setBusyId(order.id);
    setError("");
    try {
      const res = await fetch(
        `/api/admin/orders?orderId=${encodeURIComponent(order.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not remove order.");
        return;
      }
      setConfirmRemoveOrder(null);
      await loadOrders();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-heading font-semibold text-ink">
            Orders
          </h1>
          <p className="mt-1 text-body text-ink-2">
            Mark delivered once handed over to finalize inventory deduction.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="https://docs.google.com/spreadsheets/d/1-DnQQMRAau2hFa-jAlB6Q0oLBSk3irLHXpt5YZZ3hxo/edit?usp=sharing"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-base font-bold text-white shadow-accent transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-desk"
            title="Open live Google Spreadsheet"
          >
            <FileSpreadsheet className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            Open sheet
          </a>
          <Button variant="quiet" onClick={() => setShowExcelModal(true)}>
            <Link2 className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            Feed URLs
          </Button>
          <Button variant="secondary" onClick={loadOrders} loading={loading}>
            {!loading && (
              <RefreshCw className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            )}
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="no-print">
          <Alert variant="danger">{error}</Alert>
        </div>
      )}

      {/* Search Bar & Mess-Based Tabs */}
      <Panel className="no-print flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {ORDER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Button
                key={tab.key}
                variant={active ? "primary" : "quiet"}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label} ({tabCounts[tab.key]})
              </Button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 stroke-[1.75] text-ink-2"
            aria-hidden="true"
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search recipient name"
            className="pl-12 pr-10"
            aria-label="Search orders by recipient name"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-2 hover:bg-soft"
              aria-label="Clear search"
            >
              <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            </button>
          )}
        </div>
      </Panel>

      {/* Mobile Stacked Order Cards */}
      <div className="no-print space-y-4 md:hidden">
        {filteredOrders.length === 0 ? (
          <Panel className="p-6 text-center text-body text-ink-2">
            {orders.length === 0
              ? "No orders yet. Orders will appear here once buyers check out."
              : `No matching orders found${
                  activeTab !== "ALL" ? ` in ${activeTab}` : ""
                }${searchQuery ? ` for "${searchQuery}"` : ""}.`}
          </Panel>
        ) : (
          filteredOrders.map((order) => {
            const isDelivered = order.status === "Delivered";
            const isCancelled = order.status === "Cancelled";
            const isPendingOtp = order.status === "Pending OTP";
            const assignedMess = getAssignedMess(order);

            return (
              <Panel key={order.id} className="space-y-4 p-6">
                <div className="flex items-start justify-between gap-3 border-b border-ink/[0.16] pb-3">
                  <div>
                    <p className="text-body font-bold text-accent-text">
                      {order.order_code}
                    </p>
                    <p className="text-small text-ink-2">
                      {formatINR(order.subtotal)}
                    </p>
                  </div>
                  <Badge variant="soft">{assignedMess}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-4 text-small">
                  <div>
                    <p className="font-semibold text-ink-2">Sender</p>
                    <p className="font-semibold text-ink">{order.buyer_name}</p>
                    <p className="text-ink-2">{order.buyer_id}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-ink-2">Recipient</p>
                    {order.is_self_gift ? (
                      <p className="font-semibold text-ink">Self at stall</p>
                    ) : (
                      <>
                        <p className="font-semibold text-ink">
                          {order.recipient_name}
                        </p>
                        <p className="text-ink-2">
                          Hostel {order.recipient_hostel}
                        </p>
                        <p className="text-ink-2">{order.recipient_id}</p>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-1 border-t border-ink/[0.16] pt-3 text-small text-ink">
                  {order.items.map((i) => (
                    <p key={i.product_id}>
                      {i.name} x {i.quantity}
                    </p>
                  ))}
                  <p className="text-ink-2">{formatDateTime(order.created_at)}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {isPendingOtp ? (
                    <Badge variant="warning">Pending OTP</Badge>
                  ) : isCancelled ? (
                    <Badge variant="neutral">Cancelled</Badge>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => toggleDelivered(order)}
                      className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-small font-bold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-50 ${
                        isDelivered
                          ? "bg-success hover:opacity-95 focus-visible:ring-success"
                          : "bg-danger hover:opacity-95 focus-visible:ring-danger"
                      }`}
                    >
                      {isDelivered ? (
                        <CheckCircle2
                          className="h-5 w-5 stroke-[1.75]"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="h-5 w-5 stroke-[1.75]"
                          aria-hidden="true"
                        />
                      )}
                      {isDelivered ? "Delivered" : "Not delivered"}
                    </button>
                  )}

                  <IconButton
                    aria-label={`View receipt for ${order.order_code}`}
                    onClick={() => setReceiptOrder(order)}
                  >
                    <Receipt className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  </IconButton>

                  {!isDelivered && !isCancelled && (
                    <Button
                      variant="dangerOutline"
                      disabled={busyId === order.id}
                      onClick={() => cancelOrder(order)}
                    >
                      <XCircle className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                      Cancel
                    </Button>
                  )}
                </div>
              </Panel>
            );
          })
        )}
      </div>

      {/* Desktop Orders Table */}
      <Table className="no-print hidden md:block">
        <TableHead>
          <tr>
            <TableHeaderCell>Order</TableHeaderCell>
            <TableHeaderCell>Sender</TableHeaderCell>
            <TableHeaderCell>Recipient</TableHeaderCell>
            <TableHeaderCell>Hostel</TableHeaderCell>
            <TableHeaderCell>Items</TableHeaderCell>
            <TableHeaderCell>Date and time</TableHeaderCell>
            <TableHeaderCell>Mess</TableHeaderCell>
            <TableHeaderCell className="text-center">Delivered</TableHeaderCell>
            <TableHeaderCell className="text-right">Actions</TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {filteredOrders.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="py-12 text-center text-ink-2">
                {orders.length === 0
                  ? "No orders yet. Orders will appear here once buyers check out."
                  : `No matching orders found${
                      activeTab !== "ALL" ? ` in ${activeTab}` : ""
                    }${searchQuery ? ` for "${searchQuery}"` : ""}.`}
              </TableCell>
            </TableRow>
          ) : (
            filteredOrders.map((order) => {
              const isDelivered = order.status === "Delivered";
              const isCancelled = order.status === "Cancelled";
              const isPendingOtp = order.status === "Pending OTP";
              const assignedMess = getAssignedMess(order);

              return (
                <TableRow
                  key={order.id}
                  className={isDelivered ? "bg-success/5" : ""}
                >
                  <TableCell className="whitespace-nowrap">
                    <p className="font-bold text-accent-text">
                      {order.order_code}
                    </p>
                    <p className="text-small text-ink-2">
                      {formatINR(order.subtotal)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="font-semibold text-ink">{order.buyer_name}</p>
                    <p className="text-small text-ink-2">{order.buyer_id}</p>
                  </TableCell>
                  <TableCell>
                    {order.is_self_gift ? (
                      <Badge variant="soft">Self at stall</Badge>
                    ) : (
                      <>
                        <p className="font-semibold text-ink">
                          {order.recipient_name}
                        </p>
                        <p className="text-small text-ink-2">
                          {order.recipient_id}
                        </p>
                      </>
                    )}
                  </TableCell>
                  <TableCell className="font-semibold text-ink">
                    {order.is_self_gift ? "Stall" : order.recipient_hostel}
                  </TableCell>
                  <TableCell className="text-small text-ink min-w-[160px]">
                    {order.items.map((i) => (
                      <div key={i.product_id}>
                        {i.name} x <strong>{i.quantity}</strong>
                      </div>
                    ))}
                  </TableCell>
                  <TableCell className="text-small text-ink-2 whitespace-nowrap">
                    {formatDateTime(order.created_at)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant="soft">{assignedMess}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {isPendingOtp ? (
                      <Badge variant="warning">Pending OTP</Badge>
                    ) : isCancelled ? (
                      <Badge variant="neutral">Cancelled</Badge>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => toggleDelivered(order)}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-small font-bold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-50 ${
                          isDelivered
                            ? "bg-success hover:opacity-95 focus-visible:ring-success"
                            : "bg-danger hover:opacity-95 focus-visible:ring-danger"
                        }`}
                      >
                        {isDelivered ? (
                          <CheckCircle2
                            className="h-5 w-5 stroke-[1.75]"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="h-5 w-5 stroke-[1.75]"
                            aria-hidden="true"
                          />
                        )}
                        {isDelivered ? "Delivered" : "Not delivered"}
                      </button>
                    )}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <IconButton
                        aria-label={`View receipt for ${order.order_code}`}
                        onClick={() => setReceiptOrder(order)}
                        title="View stored receipt"
                      >
                        <Receipt className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                      </IconButton>
                      {!isDelivered && !isCancelled && (
                        <Button
                          variant="dangerOutline"
                          disabled={busyId === order.id}
                          onClick={() => cancelOrder(order)}
                        >
                          <XCircle
                            className="h-5 w-5 stroke-[1.75]"
                            aria-hidden="true"
                          />
                          Cancel
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {/* Separate Cancelled Orders Section */}
      {cancelledOrders.length > 0 && (
        <Panel className="no-print overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.16] px-6 py-4">
            <h2 className="font-display text-subheading font-semibold text-danger-text">
              Cancelled orders ({cancelledOrders.length})
            </h2>
            <span className="text-small text-ink-2">
              Stock from cancelled orders has been released.
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-small">
              <thead className="border-b border-ink/[0.16] bg-soft/60 text-small font-bold text-ink">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Sender</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Hostel</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Date and time</th>
                  <th className="px-4 py-3">Mess</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/[0.16]">
                {cancelledOrders.map((order) => {
                  const assignedMess = getAssignedMess(order);
                  return (
                    <tr key={order.id} className="hover:bg-soft/30">
                      <TableCell className="whitespace-nowrap">
                        <p className="font-bold text-ink">{order.order_code}</p>
                        <p className="text-small text-ink-2">
                          {formatINR(order.subtotal)}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-ink">
                          {order.buyer_name}
                        </p>
                        <p className="text-small text-ink-2">{order.buyer_id}</p>
                      </TableCell>
                      <TableCell>
                        {order.is_self_gift ? (
                          <Badge variant="soft">Self at stall</Badge>
                        ) : (
                          <>
                            <p className="font-semibold text-ink">
                              {order.recipient_name}
                            </p>
                            <p className="text-small text-ink-2">
                              {order.recipient_id}
                            </p>
                          </>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold text-ink">
                        {order.is_self_gift ? "Stall" : order.recipient_hostel}
                      </TableCell>
                      <TableCell className="text-ink min-w-[160px]">
                        {order.items.map((i) => (
                          <div key={i.product_id}>
                            {i.name} x <strong>{i.quantity}</strong>
                          </div>
                        ))}
                      </TableCell>
                      <TableCell className="text-ink-2 whitespace-nowrap">
                        {formatDateTime(order.created_at)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant="neutral">{assignedMess}</Badge>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <IconButton
                            aria-label={`View receipt for ${order.order_code}`}
                            onClick={() => setReceiptOrder(order)}
                          >
                            <Receipt
                              className="h-5 w-5 stroke-[1.75]"
                              aria-hidden="true"
                            />
                          </IconButton>
                          <Button
                            variant="dangerOutline"
                            disabled={busyId === order.id}
                            onClick={() => setConfirmRemoveOrder(order)}
                          >
                            <Trash2
                              className="h-5 w-5 stroke-[1.75]"
                              aria-hidden="true"
                            />
                            Remove
                          </Button>
                        </div>
                      </TableCell>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Confirm Remove Cancelled Order Modal (solid danger confirm) */}
      <Modal
        open={Boolean(confirmRemoveOrder)}
        onClose={() => setConfirmRemoveOrder(null)}
        title="Remove cancelled order"
        subtitle={
          confirmRemoveOrder
            ? `Permanently delete order ${confirmRemoveOrder.order_code} from the list?`
            : ""
        }
      >
        {confirmRemoveOrder && (
          <div className="space-y-4">
            <p className="text-body text-ink-2">
              This removes the cancelled order record permanently.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={() => setConfirmRemoveOrder(null)}
              >
                Keep order
              </Button>
              <Button
                variant="danger"
                loading={busyId === confirmRemoveOrder.id}
                onClick={() => executeRemoveOrder(confirmRemoveOrder)}
              >
                <Trash2 className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                Remove order
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Stored Receipt Modal */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/45 p-4"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="relative w-full max-w-[680px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print mb-2 flex justify-end">
              <IconButton
                aria-label="Close receipt"
                onClick={() => setReceiptOrder(null)}
              >
                <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              </IconButton>
            </div>
            <ReceiptView order={receiptOrder} showPrintButton />
          </div>
        </div>
      )}

      {/* Link to Excel Modal */}
      <Modal
        open={showExcelModal}
        onClose={() => setShowExcelModal(false)}
        maxWidth="max-w-xl"
        title="Live spreadsheet feed URLs"
        subtitle="Use these URLs in Microsoft Excel or Google Sheets to sync orders live."
      >
        <div className="space-y-4">
          {(["all", "buyer"] as const).map((kind) => {
            const origin =
              typeof window !== "undefined" ? window.location.origin : "";
            const url = `${origin}/api/admin/orders/feed?sheet=${kind}&token=${excelFeedToken}`;
            return (
              <div
                key={kind}
                className="space-y-2 rounded-2xl bg-soft/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-small font-bold text-ink">
                    {kind === "all"
                      ? "Sheet 1: All details (buyer, recipient, status)"
                      : "Sheet 2: Buyer only (name, ID, email, products, amount, status)"}
                  </span>
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(url);
                      setCopiedFeed(kind);
                      setTimeout(() => setCopiedFeed(null), 2000);
                    }}
                  >
                    <Copy className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                    {copiedFeed === kind ? "Copied" : "Copy URL"}
                  </Button>
                </div>
                <p className="break-all text-small text-ink-2">{url}</p>
              </div>
            );
          })}

          <Alert variant="success" title="Row highlighting formulas">
            Sheet 1 delivered formula: =$O2=&quot;Delivered&quot;. Sheet 2
            delivered formula: =$I2=&quot;Delivered&quot;.
          </Alert>

          <Alert variant="warning" title="Google Sheets 1 minute sync">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                Use Apps Script for a 1 minute refresh instead of IMPORTDATA.
              </span>
              <Button
                variant="quiet"
                onClick={async () => {
                  const origin =
                    typeof window !== "undefined" ? window.location.origin : "";
                  const script = `function syncCraftsOfJoy() {\n  var ss = SpreadsheetApp.getActiveSpreadsheet();\n  var feeds = [\n    { name: "All Details", url: "${origin}/api/admin/orders/feed?sheet=all&token=${excelFeedToken}" },\n    { name: "Buyer Only", url: "${origin}/api/admin/orders/feed?sheet=buyer&token=${excelFeedToken}" }\n  ];\n  feeds.forEach(function(f) {\n    var sheet = ss.getSheetByName(f.name) || ss.insertSheet(f.name);\n    var csv = UrlFetchApp.fetch(f.url, { muteHttpExceptions: true }).getContentText();\n    var rows = Utilities.parseCsv(csv);\n    sheet.clearContents();\n    if (rows.length > 0) {\n      sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);\n    }\n  });\n}`;
                  await navigator.clipboard.writeText(script);
                  setCopiedFeed("script");
                  setTimeout(() => setCopiedFeed(null), 2000);
                }}
              >
                <Copy className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                {copiedFeed === "script" ? "Copied script" : "Copy script"}
              </Button>
            </div>
          </Alert>
        </div>
      </Modal>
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
