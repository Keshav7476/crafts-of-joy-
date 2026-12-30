"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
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
  SolidPanel,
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
  { key: "ALL", label: "All Orders" },
  { key: "A Mess", label: "A Mess Orders" },
  { key: "C Mess", label: "C Mess Orders" },
  { key: "D Mess", label: "D Mess Orders" },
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

  async function removeOrder(order: Order) {
    if (
      !confirm(
        `Permanently remove cancelled order ${order.order_code} from the list?`
      )
    ) {
      return;
    }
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
      await loadOrders();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-wood-900">Orders</h1>
          <p className="text-sm text-wood-700">
            Toggle delivered (green = delivered, red = not delivered) to finalize
            inventory deduction.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://docs.google.com/spreadsheets/d/1-DnQQMRAau2hFa-jAlB6Q0oLBSk3irLHXpt5YZZ3hxo/edit?usp=sharing"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-sakura-600 px-3.5 py-2 text-xs font-medium text-white shadow-soft hover:bg-sakura-700 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sakura-600"
            title="Open live Google Spreadsheet"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            Open Excel Sheet
          </a>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowExcelModal(true)}
            title="Get live Excel / Google Sheets feed URLs"
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Link to Excel
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={loadOrders}
            loading={loading}
          >
            {!loading && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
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
      <SolidPanel className="no-print flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {ORDER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Button
                key={tab.key}
                size="sm"
                variant={active ? "primary" : "secondary"}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    active ? "bg-white/20 text-white" : "bg-wood-100 text-wood-900"
                  }`}
                >
                  {tabCounts[tab.key]}
                </span>
              </Button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-wood-700"
            aria-hidden="true"
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by recipient name..."
            className="pl-9 pr-8 py-2 text-xs"
            aria-label="Search orders by recipient name"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-wood-700 hover:bg-wood-100"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </SolidPanel>

      <Table className="no-print">
        <TableHead>
          <tr>
            <TableHeaderCell>Order</TableHeaderCell>
            <TableHeaderCell>Sender Name</TableHeaderCell>
            <TableHeaderCell>Recipient Name</TableHeaderCell>
            <TableHeaderCell>Hostel</TableHeaderCell>
            <TableHeaderCell>Items</TableHeaderCell>
            <TableHeaderCell>Date &amp; Time</TableHeaderCell>
            <TableHeaderCell>Assigned Mess</TableHeaderCell>
            <TableHeaderCell className="text-center">Delivered</TableHeaderCell>
            <TableHeaderCell className="text-right">Actions</TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {filteredOrders.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="py-10 text-center text-wood-700">
                {orders.length === 0
                  ? "No orders yet. Once buyers place orders, they will appear here."
                  : `No matching orders found${
                      activeTab !== "ALL" ? ` in ${activeTab} Orders` : ""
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
                  <TableCell className="font-mono text-xs font-semibold text-sakura-600 whitespace-nowrap">
                    {order.order_code}
                    <p className="text-[11px] font-sans font-normal text-wood-700">
                      {formatINR(order.subtotal)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-wood-900">
                      {order.buyer_name}
                    </p>
                    <p className="text-[11px] text-wood-700 font-mono">
                      {order.buyer_id}
                    </p>
                  </TableCell>
                  <TableCell>
                    {order.is_self_gift ? (
                      <Badge variant="sakura">Self (At Stall)</Badge>
                    ) : (
                      <>
                        <p className="font-medium text-wood-900">
                          {order.recipient_name}
                        </p>
                        <p className="text-[11px] text-wood-700 font-mono">
                          {order.recipient_id}
                        </p>
                      </>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-wood-900">
                    {order.is_self_gift ? "—" : order.recipient_hostel}
                  </TableCell>
                  <TableCell className="text-xs text-wood-700 min-w-[160px]">
                    {order.items.map((i) => (
                      <div key={i.product_id}>
                        {i.name} × <strong className="text-wood-900">{i.quantity}</strong>
                      </div>
                    ))}
                  </TableCell>
                  <TableCell className="text-xs text-wood-700 whitespace-nowrap">
                    {formatDateTime(order.created_at)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge
                      variant={
                        assignedMess === "A Mess"
                          ? "sakura"
                          : assignedMess === "C Mess"
                          ? "lavender"
                          : "neutral"
                      }
                    >
                      {assignedMess}
                    </Badge>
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
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:opacity-50 ${
                          isDelivered
                            ? "bg-success hover:bg-success/90 focus-visible:ring-success"
                            : "bg-danger hover:bg-danger/90 focus-visible:ring-danger"
                        }`}
                      >
                        <span className="h-2 w-2 rounded-full bg-white/90" aria-hidden="true" />
                        {isDelivered ? "Delivered" : "Not Delivered"}
                      </button>
                    )}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <IconButton
                        aria-label={`View receipt for ${order.order_code}`}
                        onClick={() => setReceiptOrder(order)}
                        title="View stored receipt"
                      >
                        <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                      </IconButton>
                      {!isDelivered && !isCancelled && (
                        <Button
                          size="sm"
                          variant="dangerOutline"
                          disabled={busyId === order.id}
                          onClick={() => cancelOrder(order)}
                          className="px-2.5 py-1.5"
                          title="Cancel order & release stock"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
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
        <SolidPanel className="no-print overflow-hidden border-danger/30">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-danger/20 bg-danger/5 px-5 py-3">
            <h2 className="font-display text-xl text-danger">
              Cancelled Orders ({cancelledOrders.length})
            </h2>
            <span className="text-xs text-danger">
              Stock from these orders has already been released.
            </span>
          </div>
          <div className="overflow-x-auto bg-white">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="border-b border-wood-200 bg-wood-100/70 text-xs font-semibold uppercase tracking-wider text-wood-700">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Sender Name</th>
                  <th className="px-4 py-3">Recipient Name</th>
                  <th className="px-4 py-3">Hostel</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Assigned Mess</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-wood-200/70">
                {cancelledOrders.map((order) => {
                  const assignedMess = getAssignedMess(order);
                  return (
                    <tr key={order.id} className="bg-danger/[0.02]">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-wood-900 whitespace-nowrap">
                        {order.order_code}
                        <p className="text-[11px] font-sans font-normal text-wood-700">
                          {formatINR(order.subtotal)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-wood-900">
                          {order.buyer_name}
                        </p>
                        <p className="text-[11px] text-wood-700 font-mono">
                          {order.buyer_id}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {order.is_self_gift ? (
                          <Badge variant="sakura">Self (At Stall)</Badge>
                        ) : (
                          <>
                            <p className="font-medium text-wood-900">
                              {order.recipient_name}
                            </p>
                            <p className="text-[11px] text-wood-700 font-mono">
                              {order.recipient_id}
                            </p>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-wood-900">
                        {order.is_self_gift ? "—" : order.recipient_hostel}
                      </td>
                      <td className="px-4 py-3 text-xs text-wood-700 min-w-[160px]">
                        {order.items.map((i) => (
                          <div key={i.product_id}>
                            {i.name} × <strong className="text-wood-900">{i.quantity}</strong>
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-3 text-xs text-wood-700 whitespace-nowrap">
                        {formatDateTime(order.created_at)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant="neutral">{assignedMess}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <IconButton
                            aria-label={`View receipt for ${order.order_code}`}
                            onClick={() => setReceiptOrder(order)}
                            title="View stored receipt"
                          >
                            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                          </IconButton>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={busyId === order.id}
                            onClick={() => removeOrder(order)}
                            className="px-2.5 py-1.5"
                            title="Remove cancelled order"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SolidPanel>
      )}

      {/* Stored Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-wood-900/40 p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl">
            <IconButton
              aria-label="Close receipt"
              onClick={() => setReceiptOrder(null)}
              className="no-print absolute -top-3 -right-3 z-10 shadow-soft"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </IconButton>
            <ReceiptView order={receiptOrder} showPrintButton />
          </div>
        </div>
      )}

      {/* Link to Excel Modal */}
      <Modal
        open={showExcelModal}
        onClose={() => setShowExcelModal(false)}
        surface="solid"
        maxWidth="max-w-xl"
        title="Link Live Orders to Microsoft Excel"
        subtitle="Use these two URLs in Excel (Data → From Web) to keep both sheets synced live."
      >
        <div className="space-y-4">
          {(["all", "buyer"] as const).map((kind) => {
            const origin =
              typeof window !== "undefined" ? window.location.origin : "";
            const url = `${origin}/api/admin/orders/feed?sheet=${kind}&token=${excelFeedToken}`;
            return (
              <div
                key={kind}
                className="rounded-2xl border border-wood-200 bg-white p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-wood-900">
                    {kind === "all"
                      ? "Sheet 1: All Details (Buyer + Recipient + Status)"
                      : "Sheet 2: Buyer Only (Name, ID, Email, Products, ₹, Status)"}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(url);
                      setCopiedFeed(kind);
                      setTimeout(() => setCopiedFeed(null), 2000);
                    }}
                    className="px-2.5 py-1"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {copiedFeed === kind ? "Copied!" : "Copy URL"}
                  </Button>
                </div>
                <p className="break-all font-mono text-[11px] text-wood-700 bg-cream rounded-xl border border-wood-200 px-2.5 py-1.5">
                  {url}
                </p>
              </div>
            );
          })}

          <Alert variant="success" title="Green = Delivered · Red = Undelivered">
            Select all rows → <strong>Conditional Formatting → Custom formula</strong>:
            <br />
            <code className="font-mono text-[11px]">
              =$O2=&quot;Delivered&quot;
            </code>{" "}
            (Sheet 1) /{" "}
            <code className="font-mono text-[11px]">
              =$I2=&quot;Delivered&quot;
            </code>{" "}
            (Sheet 2)
          </Alert>

          <Alert variant="warning" title="Google Sheets 1-Minute Sync">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px]">
                <code>=IMPORTDATA</code> caches for ~1 hour. Use Apps Script for 1-minute refresh.
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const origin =
                    typeof window !== "undefined" ? window.location.origin : "";
                  const script = `function syncCraftsOfJoy() {\n  var ss = SpreadsheetApp.getActiveSpreadsheet();\n  var feeds = [\n    { name: "All Details", url: "${origin}/api/admin/orders/feed?sheet=all&token=${excelFeedToken}" },\n    { name: "Buyer Only", url: "${origin}/api/admin/orders/feed?sheet=buyer&token=${excelFeedToken}" }\n  ];\n  feeds.forEach(function(f) {\n    var sheet = ss.getSheetByName(f.name) || ss.insertSheet(f.name);\n    var csv = UrlFetchApp.fetch(f.url, { muteHttpExceptions: true }).getContentText();\n    var rows = Utilities.parseCsv(csv);\n    sheet.clearContents();\n    if (rows.length > 0) {\n      sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);\n    }\n  });\n}`;
                  await navigator.clipboard.writeText(script);
                  setCopiedFeed("script");
                  setTimeout(() => setCopiedFeed(null), 2000);
                }}
              >
                <Copy className="h-3 w-3" aria-hidden="true" />
                {copiedFeed === "script" ? "Copied Script!" : "Copy Apps Script"}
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
