"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  Boxes,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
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
} from "@/components/ui";
import { AdminShell } from "@/components/AdminShell";
import { MESSES, formatDateTime } from "@/lib/constants";
import {
  InventoryHistoryEntry,
  MessName,
  ProductWithStock,
  StockLocation,
} from "@/lib/types";

const ALL_LOCATIONS: StockLocation[] = ["Reserve", ...MESSES];

function InventoryContent() {
  const [products, setProducts] = useState<ProductWithStock[]>([]);
  const [history, setHistory] = useState<InventoryHistoryEntry[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<"stock" | "sales">("stock");
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState("");

  const [transferState, setTransferState] = useState<{
    product: ProductWithStock;
    source: StockLocation;
    available: number;
  } | null>(null);
  const [allocations, setAllocations] = useState<Record<string, string>>({});
  const [transferReason, setTransferReason] = useState("");
  const [savingTransfer, setSavingTransfer] = useState(false);

  const [addReserveProduct, setAddReserveProduct] =
    useState<ProductWithStock | null>(null);
  const [addQty, setAddQty] = useState("10");
  const [addReason, setAddReason] = useState("");
  const [savingAdd, setSavingAdd] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/inventory", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load inventory");
      const data = await res.json();
      setProducts(data.products || []);
      setHistory(data.history || []);
    } catch {
      setError("Could not load inventory data. Refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleResetAllToZero() {
    if (
      !confirm(
        "Reset ALL inventory quantities (Reserve, A Mess, C Mess, D Mess) to 0?"
      )
    ) {
      return;
    }
    setResetting(true);
    setError("");
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_all_zero" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reset inventory. Try again.");
        return;
      }
      await loadData();
    } catch {
      setError("Network error while resetting inventory. Try again.");
    } finally {
      setResetting(false);
    }
  }

  async function handleSeedSample() {
    setSeeding(true);
    setError("");
    try {
      const res = await fetch("/api/admin/inventory", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load sample inventory.");
        return;
      }
      await loadData();
    } catch {
      setError("Network error while loading sample inventory. Try again.");
    } finally {
      setSeeding(false);
    }
  }

  function openTransferModal(product: ProductWithStock, source: StockLocation) {
    const available =
      source === "Reserve" ? product.reserve : product.stock[source].available;
    const initial: Record<string, string> = {};
    for (const loc of ALL_LOCATIONS) {
      if (loc !== source) initial[loc] = "0";
    }
    setTransferState({ product, source, available });
    setAllocations(initial);
    setTransferReason("");
    setError("");
  }

  function openAddReserveModal(product: ProductWithStock) {
    setAddReserveProduct(product);
    setAddQty("10");
    setAddReason("");
    setError("");
  }

  async function handleConfirmTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!transferState) return;
    setSavingTransfer(true);
    setError("");
    try {
      const numericAllocations: Partial<Record<StockLocation, number>> = {};
      for (const loc of ALL_LOCATIONS) {
        if (loc !== transferState.source) {
          numericAllocations[loc] = Number(allocations[loc] || 0);
        }
      }

      const res = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "transfer",
          productId: transferState.product.id,
          source: transferState.source,
          allocations: numericAllocations,
          reason: transferReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to transfer stock. Check quantities and try again.");
        return;
      }
      setTransferState(null);
      await loadData();
    } catch {
      setError("Network error while transferring stock. Try again.");
    } finally {
      setSavingTransfer(false);
    }
  }

  async function handleConfirmAddReserve(e: React.FormEvent) {
    e.preventDefault();
    if (!addReserveProduct) return;
    setSavingAdd(true);
    setError("");
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_reserve",
          productId: addReserveProduct.id,
          addQuantity: Number(addQty || 0),
          reason: addReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add stock to Reserve. Try again.");
        return;
      }
      setAddReserveProduct(null);
      await loadData();
    } catch {
      setError("Network error while adding to Reserve. Try again.");
    } finally {
      setSavingAdd(false);
    }
  }

  const salesSummary = useMemo(() => {
    const rows = products.map((product) => {
      const avail =
        product.reserve +
        MESSES.reduce((s, m) => s + product.stock[m].available, 0);
      const delivered = MESSES.reduce(
        (s, m) => s + product.stock[m].delivered,
        0
      );
      const undelivered = MESSES.reduce(
        (s, m) => s + (product.stock[m].not_delivered ?? 0),
        0
      );
      const sold = delivered + undelivered;
      const totalAdded = avail + delivered;
      const percent =
        totalAdded > 0 ? Math.min(100, (sold / totalAdded) * 100) : 0;
      return {
        id: product.id,
        name: product.name,
        avail,
        delivered,
        undelivered,
        sold,
        totalAdded,
        percent,
      };
    });

    const totals = rows.reduce(
      (acc, r) => ({
        avail: acc.avail + r.avail,
        delivered: acc.delivered + r.delivered,
        undelivered: acc.undelivered + r.undelivered,
        sold: acc.sold + r.sold,
        totalAdded: acc.totalAdded + r.totalAdded,
      }),
      { avail: 0, delivered: 0, undelivered: 0, sold: 0, totalAdded: 0 }
    );
    const totalPercent =
      totals.totalAdded > 0
        ? Math.min(100, (totals.sold / totals.totalAdded) * 100)
        : 0;

    return { rows, totals, totalPercent };
  }, [products]);

  const alerts: { sku: string; name: string; mess: MessName; available: number }[] = [];
  for (const p of products) {
    for (const m of MESSES) {
      const avail = p.stock[m].available;
      if (avail <= p.low_stock_threshold) {
        alerts.push({ sku: p.id, name: p.name, mess: m, available: avail });
      }
    }
  }

  const transferTargets = transferState
    ? ALL_LOCATIONS.filter((l) => l !== transferState.source)
    : [];
  const transferSum = transferTargets.reduce(
    (sum, loc) => sum + Number(allocations[loc] || 0),
    0
  );

  return (
    <div className="space-y-8">
      <Card padding="lg" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-heading font-semibold text-ink">
              Inventory
            </h1>
            <p className="mt-1 text-body text-ink-2">
              Add stock into Reserve and transfer units across A, C, and D Mess.
              Tracks available, delivered, and undelivered stock per SKU.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="dangerOutline"
              size="sm"
              onClick={handleResetAllToZero}
              disabled={resetting}
              leftIcon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
            >
              {resetting ? "Resetting..." : "Reset all to 0"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadData}
              disabled={loading}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button
            type="button"
            onClick={() => setActiveSubTab("stock")}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full px-4 text-small font-bold transition ${
              activeSubTab === "stock"
                ? "bg-accent text-white shadow-accent"
                : "bg-soft text-ink hover:bg-blob/60"
            }`}
          >
            <Boxes className="h-4 w-4 shrink-0" aria-hidden="true" />
            Stock and transfers
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("sales")}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full px-4 text-small font-bold transition tabular-nums ${
              activeSubTab === "sales"
                ? "bg-accent text-white shadow-accent"
                : "bg-soft text-ink hover:bg-blob/60"
            }`}
          >
            <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Units sold ({salesSummary.totals.sold}/{salesSummary.totals.totalAdded})
          </button>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        {activeSubTab === "sales" ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-y hairline-divider py-4 text-body">
              <span>
                Sold: <strong className="tabular-nums text-ink">{salesSummary.totals.sold} / {salesSummary.totals.totalAdded}</strong>{" "}
                <span className="text-ink-2 tabular-nums">({salesSummary.totalPercent.toFixed(1)}%)</span>
              </span>
              <span>
                Delivered: <strong className="tabular-nums text-success">{salesSummary.totals.delivered}</strong>
              </span>
              <span>
                Undelivered: <strong className="tabular-nums text-ink">{salesSummary.totals.undelivered}</strong>
              </span>
              <span>
                Unsold: <strong className="tabular-nums text-ink">{Math.max(0, salesSummary.totals.totalAdded - salesSummary.totals.sold)}</strong>
              </span>
            </div>

            <div className="space-y-3 md:hidden">
              {salesSummary.rows.map((row) => (
                <Panel key={row.id} padding="sm" className="space-y-2 border border-ink/10 shadow-none bg-soft/30">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-small text-ink-2">{row.id}</p>
                      <p className="font-bold text-ink">{row.name}</p>
                    </div>
                    <Badge variant="soft" className="tabular-nums">{row.percent.toFixed(1)}%</Badge>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-soft">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${row.percent}%` }} />
                  </div>
                  <p className="text-small text-ink-2 tabular-nums">
                    Delivered: {row.delivered}, Undelivered: {row.undelivered}, Sold: {row.sold} / {row.totalAdded}
                  </p>
                </Panel>
              ))}
            </div>

            <TableContainer className="hidden md:block shadow-none border border-ink/10">
              <Table>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Product</TableHeaderCell>
                    <TableHeaderCell className="text-center">Delivered</TableHeaderCell>
                    <TableHeaderCell className="text-center">Undelivered</TableHeaderCell>
                    <TableHeaderCell className="text-center">Sold</TableHeaderCell>
                    <TableHeaderCell className="text-center">Total added</TableHeaderCell>
                    <TableHeaderCell className="w-[220px]">Percent sold</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {salesSummary.rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <p className="text-small text-ink-2">{row.id}</p>
                        <p className="font-semibold text-ink">{row.name}</p>
                      </TableCell>
                      <TableCell className="text-center font-semibold tabular-nums text-success">{row.delivered}</TableCell>
                      <TableCell className="text-center font-semibold tabular-nums text-ink">{row.undelivered}</TableCell>
                      <TableCell className="text-center font-bold tabular-nums text-accent-text">{row.sold}</TableCell>
                      <TableCell className="text-center font-semibold tabular-nums text-ink">{row.totalAdded}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-soft">
                            <div className="h-full rounded-full bg-accent" style={{ width: `${row.percent}%` }} />
                          </div>
                          <span className="w-12 text-right font-semibold tabular-nums text-ink">
                            {row.percent.toFixed(1)}%
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </div>
        ) : (
          <div className="space-y-6">
            {alerts.length > 0 && (
              <Alert variant="warning" title={`Stock alerts (${alerts.length})`}>
                <div className="flex flex-wrap gap-2 mt-2">
                  {alerts.map((a) => (
                    <Badge
                      key={`${a.sku}-${a.mess}`}
                      variant={a.available === 0 ? "danger" : "neutral"}
                    >
                      {a.sku}, {a.mess}: {a.available === 0 ? "Out of stock" : `${a.available} left`}
                    </Badge>
                  ))}
                </div>
              </Alert>
            )}

            {/* Mobile Inventory Cards */}
            <div className="space-y-4 md:hidden">
              {products.length === 0 && !loading ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-body font-semibold text-ink">
                    No inventory items found yet.
                  </p>
                  <Button variant="primary" size="sm" onClick={handleSeedSample} disabled={seeding}>
                    {seeding ? "Adding..." : "Load sample inventory"}
                  </Button>
                </div>
              ) : (
                products.map((product) => {
                  const aggAvail =
                    product.reserve +
                    MESSES.reduce((s, m) => s + product.stock[m].available, 0);
                  const aggDelivered = MESSES.reduce((s, m) => s + product.stock[m].delivered, 0);
                  const aggUndelivered = MESSES.reduce((s, m) => s + (product.stock[m].not_delivered ?? 0), 0);

                  return (
                    <Panel key={product.id} padding="sm" className="space-y-3 border border-ink/10 shadow-none bg-soft/25">
                      <div className="border-b hairline-divider pb-2">
                        <p className="text-small text-ink-2">{product.id}</p>
                        <h3 className="font-display text-subheading font-semibold text-ink">{product.name}</h3>
                      </div>

                      <div className="rounded-2xl bg-paper p-3 space-y-2">
                        <div className="flex items-baseline justify-between">
                          <span className="text-small font-bold text-ink">Reserve</span>
                          <span className="text-xl font-bold tabular-nums text-ink">{product.reserve} avail</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Button variant="secondary" size="sm" onClick={() => openAddReserveModal(product)} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
                            Add
                          </Button>
                          <Button variant="primary" size="sm" onClick={() => openTransferModal(product, "Reserve")} disabled={product.reserve <= 0} leftIcon={<ArrowRightLeft className="h-4 w-4" aria-hidden="true" />}>
                            Move
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {MESSES.map((m) => {
                          const cell = product.stock[m];
                          const isOut = cell.available === 0;
                          const isLow = cell.available > 0 && cell.available <= product.low_stock_threshold;
                          return (
                            <div
                              key={m}
                              className={`flex flex-col justify-between gap-2 rounded-2xl p-3 ${
                                isOut ? "bg-danger/10" : isLow ? "bg-warning/35" : "bg-paper"
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-small font-bold text-ink">{m}</span>
                                  {isOut ? <Badge variant="danger">Out</Badge> : isLow ? <Badge variant="warning">Low</Badge> : null}
                                </div>
                                <p className={`mt-1 text-xl font-bold tabular-nums ${isOut ? "text-danger" : "text-ink"}`}>
                                  {cell.available} avail
                                </p>
                                <p className="text-small text-ink-2 tabular-nums">
                                  Del: {cell.delivered}, Undel: {cell.not_delivered ?? 0}
                                </p>
                              </div>
                              <Button variant="secondary" size="sm" onClick={() => openTransferModal(product, m)} disabled={cell.available <= 0} leftIcon={<ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />}>
                                Move
                              </Button>
                            </div>
                          );
                        })}

                        <div className="flex flex-col justify-between gap-2 rounded-2xl bg-soft p-3">
                          <div>
                            <span className="text-small font-bold text-ink">Total</span>
                            <p className="mt-1 text-xl font-bold tabular-nums text-ink">{aggAvail} avail</p>
                            <p className="text-small text-ink-2 tabular-nums">
                              Del: {aggDelivered}, Undel: {aggUndelivered}
                            </p>
                          </div>
                          <span className="text-small text-ink-2">All locations</span>
                        </div>
                      </div>
                    </Panel>
                  );
                })
              )}
            </div>

            {/* Desktop Uniform Inventory Table */}
            <TableContainer className="hidden md:block shadow-none border border-ink/10">
              <Table className="min-w-[920px] table-fixed">
                <TableHead>
                  <tr>
                    <TableHeaderCell className="w-[22%]">Product</TableHeaderCell>
                    <TableHeaderCell className="w-[15.6%] px-2 text-center">Reserve</TableHeaderCell>
                    {MESSES.map((m) => (
                      <TableHeaderCell key={m} className="w-[15.6%] px-2 text-center">
                        {m}
                      </TableHeaderCell>
                    ))}
                    <TableHeaderCell className="w-[15.6%] px-2 text-center">Total</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {products.length === 0 && !loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center space-y-3">
                        <p className="text-body font-semibold text-ink">
                          No inventory items found yet.
                        </p>
                        <Button variant="primary" size="sm" onClick={handleSeedSample} disabled={seeding}>
                          {seeding ? "Adding..." : "Load sample inventory"}
                        </Button>
                      </td>
                    </tr>
                  ) : null}
                  {products.map((product) => {
                    const aggAvail =
                      product.reserve +
                      MESSES.reduce((s, m) => s + product.stock[m].available, 0);
                    const aggDelivered = MESSES.reduce((s, m) => s + product.stock[m].delivered, 0);
                    const aggUndelivered = MESSES.reduce((s, m) => s + (product.stock[m].not_delivered ?? 0), 0);

                    return (
                      <TableRow key={product.id}>
                        <TableCell>
                          <p className="text-small text-ink-2">{product.id}</p>
                          <p className="font-bold text-ink leading-snug">{product.name}</p>
                        </TableCell>

                        <TableCell className="px-2">
                          <div className="flex h-[126px] flex-col items-center justify-between rounded-2xl bg-soft/45 p-3 text-center">
                            <p className="text-2xl font-bold tabular-nums leading-none text-ink">
                              {product.reserve}
                            </p>
                            <p className="text-small text-ink-2">Central stock</p>
                            <div className="grid w-full grid-cols-2 gap-1.5">
                              <Button variant="secondary" size="sm" className="px-1.5 min-h-[34px]" onClick={() => openAddReserveModal(product)}>
                                Add
                              </Button>
                              <Button variant="primary" size="sm" className="px-1.5 min-h-[34px]" onClick={() => openTransferModal(product, "Reserve")} disabled={product.reserve <= 0}>
                                Move
                              </Button>
                            </div>
                          </div>
                        </TableCell>

                        {MESSES.map((m) => {
                          const cell = product.stock[m];
                          const isOut = cell.available === 0;
                          const isLow = cell.available > 0 && cell.available <= product.low_stock_threshold;
                          return (
                            <TableCell key={m} className="px-2">
                              <div
                                className={`flex h-[126px] flex-col items-center justify-between rounded-2xl p-3 text-center ${
                                  isOut ? "bg-danger/10" : isLow ? "bg-warning/35" : "bg-soft/25"
                                }`}
                              >
                                <div className="flex items-center justify-center gap-1.5">
                                  <span className={`text-2xl font-bold tabular-nums leading-none ${isOut ? "text-danger" : "text-ink"}`}>
                                    {cell.available}
                                  </span>
                                  {isOut ? <Badge variant="danger">Out</Badge> : isLow ? <Badge variant="warning">Low</Badge> : null}
                                </div>
                                <p className="text-small tabular-nums text-ink-2 whitespace-nowrap">
                                  Del: <strong className="text-success">{cell.delivered}</strong>, Undel: <strong className="text-ink">{cell.not_delivered ?? 0}</strong>
                                </p>
                                <Button variant="secondary" size="sm" className="w-full min-h-[34px]" onClick={() => openTransferModal(product, m)} disabled={cell.available <= 0}>
                                  Transfer
                                </Button>
                              </div>
                            </TableCell>
                          );
                        })}

                        <TableCell className="px-2">
                          <div className="flex h-[126px] flex-col items-center justify-between rounded-2xl bg-soft/75 p-3 text-center">
                            <p className="text-2xl font-bold tabular-nums leading-none text-ink">
                              {aggAvail}
                            </p>
                            <p className="text-small tabular-nums text-ink-2 whitespace-nowrap">
                              Del: <strong className="text-success">{aggDelivered}</strong>, Undel: <strong className="text-ink">{aggUndelivered}</strong>
                            </p>
                            <span className="inline-flex h-[34px] items-center justify-center text-small font-semibold text-ink-2">
                              All locations
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </div>
        )}
      </Card>

      {/* Audit Log */}
      {activeSubTab === "stock" && (
        <Card padding="none">
          <div className="flex items-center justify-between gap-2 border-b hairline-divider bg-soft/60 px-6 py-4">
            <h2 className="font-display text-subheading font-semibold text-ink">
              Inventory change history
            </h2>
            <span className="text-small text-ink-2">
              {history.length} record{history.length === 1 ? "" : "s"}
            </span>
          </div>

          {history.length === 0 ? (
            <p className="p-6 text-body text-ink-2">
              No inventory transfers or reserve additions recorded yet.
            </p>
          ) : (
            <>
              <div className="divide-y hairline-divider md:hidden">
                {history.map((entry) => {
                  const diff = entry.new_value - entry.old_value;
                  return (
                    <div key={entry.id} className="p-5 space-y-1.5 text-small">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-accent-text">{entry.changed_by}</p>
                          <p className="text-ink-2">{formatDateTime(entry.created_at)}</p>
                        </div>
                        <Badge variant={diff > 0 ? "successSoft" : diff < 0 ? "warning" : "neutral"} className="tabular-nums">
                          {diff > 0 ? `+${diff}` : diff}
                        </Badge>
                      </div>
                      <p className="font-semibold text-ink">
                        {entry.product_id}, {entry.product_name}
                      </p>
                      <p className="text-ink-2 tabular-nums">
                        {entry.mess}: {entry.old_value} to <strong className="text-ink">{entry.new_value}</strong>
                      </p>
                      {entry.reason && <p className="text-ink-2">{entry.reason}</p>}
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block">
                <TableContainer className="rounded-none shadow-none">
                  <Table>
                    <TableHead>
                      <tr>
                        <TableHeaderCell>Changed by</TableHeaderCell>
                        <TableHeaderCell>Date</TableHeaderCell>
                        <TableHeaderCell>SKU</TableHeaderCell>
                        <TableHeaderCell>Product</TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                        <TableHeaderCell className="text-right">Old</TableHeaderCell>
                        <TableHeaderCell className="text-right">New</TableHeaderCell>
                        <TableHeaderCell className="text-center">Change</TableHeaderCell>
                        <TableHeaderCell>Reason</TableHeaderCell>
                      </tr>
                    </TableHead>
                    <TableBody>
                      {history.map((entry) => {
                        const diff = entry.new_value - entry.old_value;
                        return (
                          <TableRow key={entry.id}>
                            <TableCell className="font-semibold text-accent-text whitespace-nowrap">{entry.changed_by}</TableCell>
                            <TableCell className="text-ink-2 whitespace-nowrap">{formatDateTime(entry.created_at)}</TableCell>
                            <TableCell className="text-ink whitespace-nowrap">{entry.product_id}</TableCell>
                            <TableCell className="font-semibold text-ink">{entry.product_name}</TableCell>
                            <TableCell><Badge variant="neutral">{entry.mess}</Badge></TableCell>
                            <TableCell className="text-right tabular-nums text-ink-2">{entry.old_value}</TableCell>
                            <TableCell className="text-right tabular-nums font-bold text-ink">{entry.new_value}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant={diff > 0 ? "successSoft" : diff < 0 ? "warning" : "neutral"} className="tabular-nums">
                                {diff > 0 ? `+${diff}` : diff}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-ink-2">{entry.reason || "None"}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Transfer Modal */}
      <Modal
        open={transferState !== null}
        onClose={() => setTransferState(null)}
        maxWidth="md"
        title={transferState ? `Transfer from ${transferState.source}` : ""}
        subtitle={transferState ? `${transferState.product.id}, ${transferState.product.name}` : undefined}
      >
        {transferState && (
          <form onSubmit={handleConfirmTransfer} className="space-y-4">
            <div className="rounded-2xl bg-soft/60 p-4 text-small text-ink flex items-center justify-between gap-2">
              <span>Available: <strong className="tabular-nums">{transferState.available}</strong></span>
              <span>
                Remaining:{" "}
                <strong className={`tabular-nums ${transferState.available - transferSum < 0 ? "text-danger" : "text-success"}`}>
                  {transferState.available - transferSum}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {transferTargets.map((loc) => (
                <Input
                  key={loc}
                  label={`To ${loc}`}
                  type="number"
                  min={0}
                  max={transferState.available}
                  className="text-center tabular-nums"
                  value={allocations[loc] ?? "0"}
                  onChange={(e) => setAllocations((prev) => ({ ...prev, [loc]: e.target.value }))}
                />
              ))}
            </div>

            <Input
              label="Note or reason (optional)"
              type="text"
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="Stall rebalancing"
            />

            <div className="flex items-center justify-end gap-4 pt-2">
              <Button variant="link" onClick={() => setTransferState(null)}>Cancel</Button>
              <Button
                type="submit"
                variant="primary"
                loading={savingTransfer}
                disabled={transferSum <= 0 || transferSum > transferState.available}
              >
                Transfer {transferSum}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Stock Modal */}
      <Modal
        open={addReserveProduct !== null}
        onClose={() => setAddReserveProduct(null)}
        maxWidth="md"
        title="Add stock to Reserve"
        subtitle={addReserveProduct ? `${addReserveProduct.id}, ${addReserveProduct.name}` : undefined}
      >
        {addReserveProduct && (
          <form onSubmit={handleConfirmAddReserve} className="space-y-4">
            <div className="rounded-2xl bg-soft/60 p-4 text-small text-ink">
              Current Reserve: <strong className="tabular-nums">{addReserveProduct.reserve}</strong>
            </div>

            <Input
              label="Quantity to add"
              type="number"
              min={1}
              className="tabular-nums"
              value={addQty}
              onChange={(e) => setAddQty(e.target.value)}
              required
            />

            <Input
              label="Note or reason (optional)"
              type="text"
              value={addReason}
              onChange={(e) => setAddReason(e.target.value)}
              placeholder="Received new batch from SHG"
            />

            <div className="flex items-center justify-end gap-4 pt-2">
              <Button variant="link" onClick={() => setAddReserveProduct(null)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={savingAdd}>
                Add stock
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default function AdminInventoryPage() {
  return (
    <AdminShell>
      <InventoryContent />
    </AdminShell>
  );
}
