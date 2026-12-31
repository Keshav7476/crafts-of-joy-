"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Link2,
  Receipt,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  IconButton,
  Input,
  Modal,
  Panel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeaderCell,
  TableRow,
  buttonClasses,
} from "@/components/ui";
import { AdminShell } from "@/components/AdminShell";
import { ReceiptView } from "@/components/ReceiptView";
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
      setError("Could not load orders. Refresh and try again.");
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
        const message = data.error || "Could not update delivery status. Check mess stock and try again.";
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
    <Card padding="lg" className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-heading font-semibold text-ink">
            Orders
          </h1>
          <p className="mt-1 text-body text-ink-2">
            Toggle delivered (green is delivered, red is not delivered) to
            deduct mess inventory.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://docs.google.com/spreadsheets/d/1-DnQQMRAau2hFa-jAlB6Q0oLBSk3irLHXpt5YZZ3hxo/edit?usp=sharing"
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Open sheet
          </a>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowExcelModal(true)}
            leftIcon={<Link2 className="h-4 w-4" aria-hidden="true" />}
          >
            Link to Excel
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={loadOrders}
            disabled={loading}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="danger" className="no-print">
          {error}
        </Alert>
      )}

      {/* Delivered & Not Delivered plain summary */}
      <div className="no-print flex flex-wrap items-center gap-6 border-y hairline-divider py-4 text-body">
        <span className="inline-flex items-center gap-2 text-ink">
          <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
          Delivered ({activeTab === "ALL" ? "all" : activeTab}):{" "}
          <strong className="tabular-nums">{deliverySummary.deliveredProducts}</strong>
        </span>
        <span className="inline-flex items-center gap-2 text-ink">
          <XCircle className="h-5 w-5 text-danger" aria-hidden="true" />
          Not delivered ({activeTab === "ALL" ? "all" : activeTab}):{" "}
          <strong className="tabular-nums">{deliverySummary.notDeliveredProducts}</strong>
        </span>
      </div>

      {/* Tabs & Search */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {ORDER_TABS.map((tab) => {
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
                <span className="truncate">{tab.label}</span>
                <span className="tabular-nums">{tabCounts[tab.key]}</span>
              </button>
            );
          })}
        </div>

        <Input
          wrapperClassName="w-full sm:w-72"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search recipient name or ID"
          aria-label="Search orders by recipient name or ID"
          leftIcon={<Search className="h-4 w-4" />}
          rightSlot={
            searchQuery ? (
              <IconButton
                label="Clear search"
                variant="ghost"
                size="sm"
                onClick={() => setSearchQuery("")}
                className="h-7 w-7"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            ) : null
          }
        />
      </div>

      {/* Mobile Cards */}
      <div className="no-print space-y-4 md:hidden">
        {filteredOrders.length === 0 ? (
          <p className="py-10 text-center text-body text-ink-2">
            {orders.length === 0
              ? "No orders yet."
              : `No matching orders found${activeTab !== "ALL" ? ` in ${activeTab}` : ""}.`}
          </p>
        ) : (
          filteredOrders.map((order) => {
            const isDelivered = order.status === "Delivered";
            const isPendingOtp = order.status === "Pending OTP";
            const assignedMess = getAssignedMess(order);

            return (
              <Panel key={order.id} padding="sm" className="space-y-3 border border-ink/10 shadow-none bg-soft/30">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-small font-bold text-accent-text">{order.order_code}</p>
                    <p className="text-small font-semibold tabular-nums text-ink">{formatINR(order.subtotal)}</p>
                  </div>
                  <Badge variant="neutral">{assignedMess}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-small">
                  <div>
                    <p className="font-bold text-ink-2">Sender</p>
                    <p className="font-semibold text-ink break-words">{order.buyer_name}</p>
                    <p className="text-ink-2 break-all">{order.buyer_id}</p>
                  </div>
                  <div>
                    <p className="font-bold text-ink-2">Recipient</p>
                    {order.is_self_gift ? (
                      <Badge variant="soft">Self (at stall)</Badge>
                    ) : (
                      <>
                        <p className="font-semibold text-ink break-words">{order.recipient_name}</p>
                        <p className="text-ink-2">Hostel: {order.recipient_hostel}</p>
                        <p className="text-ink-2 break-all">{order.recipient_id}</p>
                      </>
                    )}
                  </div>
                </div>

                <div className="border-t hairline-divider pt-2 text-small text-ink">
                  <p className="break-words">
                    {order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                    {order.soj_enabled ? `, SoJ (${order.soj_status || "pending"})` : ""}
                  </p>
                  <p className="text-ink-2 mt-0.5">{formatDateTime(order.created_at)}</p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {isPendingOtp ? (
                    <Badge variant="warning" className="flex-1 justify-center py-2">
                      Pending OTP
                    </Badge>
                  ) : (
                    <Button
                      variant={isDelivered ? "success" : "danger"}
                      size="sm"
                      disabled={busyId === order.id}
                      onClick={() => toggleDelivered(order)}
                      className="flex-1"
                      leftIcon={
                        isDelivered ? (
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                        )
                      }
                    >
                      {isDelivered ? "Delivered" : "Not delivered"}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setReceiptOrder(order)}
                    leftIcon={<Receipt className="h-4 w-4" aria-hidden="true" />}
                  >
                    Receipt
                  </Button>
                </div>
              </Panel>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <TableContainer className="no-print hidden md:block shadow-none border border-ink/10">
        <Table>
          <TableHead>
            <tr>
              <TableHeaderCell>Order</TableHeaderCell>
              <TableHeaderCell>Sender</TableHeaderCell>
              <TableHeaderCell>Recipient</TableHeaderCell>
              <TableHeaderCell>Hostel</TableHeaderCell>
              <TableHeaderCell>Items</TableHeaderCell>
              <TableHeaderCell>Date</TableHeaderCell>
              <TableHeaderCell>Mess</TableHeaderCell>
              <TableHeaderCell className="text-center">Delivered</TableHeaderCell>
              <TableHeaderCell className="text-right">Receipt</TableHeaderCell>
            </tr>
          </TableHead>
          <TableBody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-ink-2">
                  {orders.length === 0
                    ? "No orders yet."
                    : `No matching orders found${activeTab !== "ALL" ? ` in ${activeTab}` : ""}.`}
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => {
                const isDelivered = order.status === "Delivered";
                const isPendingOtp = order.status === "Pending OTP";
                const assignedMess = getAssignedMess(order);

                return (
                  <TableRow key={order.id} className={isDelivered ? "bg-success/5" : ""}>
                    <TableCell className="whitespace-nowrap">
                      <p className="font-bold text-accent-text">{order.order_code}</p>
                      <p className="tabular-nums text-ink-2">{formatINR(order.subtotal)}</p>
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-ink">{order.buyer_name}</p>
                      <p className="text-ink-2">{order.buyer_id}</p>
                    </TableCell>
                    <TableCell>
                      {order.is_self_gift ? (
                        <Badge variant="soft">Self (at stall)</Badge>
                      ) : (
                        <>
                          <p className="font-semibold text-ink">{order.recipient_name}</p>
                          <p className="text-ink-2">{order.recipient_id}</p>
                        </>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold text-ink">
                      {order.is_self_gift ? "None" : order.recipient_hostel}
                    </TableCell>
                    <TableCell className="text-ink min-w-[190px]">
                      {order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                      {order.soj_enabled ? `, SoJ (${order.soj_status || "pending"})` : ""}
                    </TableCell>
                    <TableCell className="text-ink-2 whitespace-nowrap">
                      {formatDateTime(order.created_at)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant="neutral">{assignedMess}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {isPendingOtp ? (
                        <Badge variant="warning">Pending OTP</Badge>
                      ) : (
                        <Button
                          variant={isDelivered ? "success" : "danger"}
                          size="sm"
                          disabled={busyId === order.id}
                          onClick={() => toggleDelivered(order)}
                          leftIcon={
                            isDelivered ? (
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <XCircle className="h-4 w-4" aria-hidden="true" />
                            )
                          }
                        >
                          {isDelivered ? "Delivered" : "Not delivered"}
                        </Button>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <IconButton
                        label="View stored receipt"
                        variant="secondary"
                        size="sm"
                        onClick={() => setReceiptOrder(order)}
                      >
                        <Receipt className="h-4 w-4" aria-hidden="true" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Stored Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/45 p-3 sm:p-6 overflow-y-auto">
          <div className="relative my-auto w-full max-w-2xl">
            <div className="no-print mb-2 flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setReceiptOrder(null)}
                leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
              >
                Close
              </Button>
            </div>
            <div className="overflow-hidden rounded-3xl bg-white shadow-card print:rounded-none print:shadow-none">
              <ReceiptView order={receiptOrder} showPrintButton />
            </div>
          </div>
        </div>
      )}

      {/* Link to Excel Modal */}
      <Modal
        open={showExcelModal}
        onClose={() => setShowExcelModal(false)}
        maxWidth="xl"
        align="top"
        title="Link live orders to Excel"
        subtitle="Use these two URLs in Excel (Data then From Web) to keep both sheets synced live."
      >
        <div className="space-y-4">
          {(["all", "buyer"] as const).map((kind) => {
            const origin = typeof window !== "undefined" ? window.location.origin : "";
            const url = `${origin}/api/admin/orders/feed?sheet=${kind}&token=${excelFeedToken}`;
            return (
              <div key={kind} className="rounded-2xl bg-soft/45 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-small font-bold text-ink">
                    {kind === "all"
                      ? "Sheet 1: All details (buyer, recipient, status)"
                      : "Sheet 2: Buyer only (name, ID, email, products, amount, status)"}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(url);
                      setCopiedFeed(kind);
                      setTimeout(() => setCopiedFeed(null), 2000);
                    }}
                    leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
                  >
                    {copiedFeed === kind ? "Copied" : "Copy URL"}
                  </Button>
                </div>
                <p className="break-all text-small text-ink-2 bg-paper rounded-xl px-3 py-2">
                  {url}
                </p>
              </div>
            );
          })}

          <Alert variant="success" title="Green is Delivered, red is Undelivered in Sheets">
            Select all rows, then Conditional Formatting and Custom formula:
            Delivered is =$O2=&quot;Delivered&quot; (Sheet 1) or =$I2=&quot;Delivered&quot; (Sheet 2).
            Undelivered is =$O2=&quot;Undelivered&quot; (Sheet 1) or =$I2=&quot;Undelivered&quot; (Sheet 2).
          </Alert>

          <Alert variant="warning">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <p className="font-bold text-ink">IMPORTDATA caches for about 1 hour.</p>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const origin = typeof window !== "undefined" ? window.location.origin : "";
                  const script = `function syncCraftsOfJoy() {\n  var ss = SpreadsheetApp.getActiveSpreadsheet();\n  var feeds = [\n    { name: "All Details", url: "${origin}/api/admin/orders/feed?sheet=all&token=${excelFeedToken}" },\n    { name: "Buyer Only", url: "${origin}/api/admin/orders/feed?sheet=buyer&token=${excelFeedToken}" }\n  ];\n  feeds.forEach(function(f) {\n    var sheet = ss.getSheetByName(f.name) || ss.insertSheet(f.name);\n    var csv = UrlFetchApp.fetch(f.url, { muteHttpExceptions: true }).getContentText();\n    var rows = Utilities.parseCsv(csv);\n    sheet.clearContents();\n    if (rows.length > 0) {\n      sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);\n    }\n  });\n}`;
                  await navigator.clipboard.writeText(script);
                  setCopiedFeed("script");
                  setTimeout(() => setCopiedFeed(null), 2000);
                }}
                leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
              >
                {copiedFeed === "script" ? "Copied script" : "Copy Apps Script"}
              </Button>
            </div>
            <p className="text-ink">
              For 1-minute refresh in Google Sheets, open Extensions then Apps
              Script, paste this script, save, and add a 1-minute time trigger
              for syncCraftsOfJoy.
            </p>
          </Alert>
        </div>
      </Modal>

      {/* Delivery Blocked Popup */}
      <Modal
        open={stockWarningModal !== null}
        onClose={() => setStockWarningModal(null)}
        maxWidth="md"
        title="Delivery blocked"
        subtitle={
          stockWarningModal
            ? `Order ${stockWarningModal.orderCode}, ${stockWarningModal.mess}`
            : undefined
        }
        leading={
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger/15 text-danger">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
        }
      >
        {stockWarningModal && (
          <>
            <Alert variant="danger">{stockWarningModal.message}</Alert>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-4">
              <Link
                href="/admin/inventory"
                className={buttonClasses({ variant: "link" })}
                onClick={() => setStockWarningModal(null)}
              >
                Go to inventory
              </Link>
              <Button variant="primary" size="sm" onClick={() => setStockWarningModal(null)}>
                OK
              </Button>
            </div>
          </>
        )}
      </Modal>
    </Card>
  );
}

export default function AdminOrdersPage() {
  return (
    <AdminShell>
      <OrdersContent />
    </AdminShell>
  );
}
