"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  Boxes,
  GitCommitHorizontal,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { JogwSpinner } from "@/components/JogwLoader";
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

  // Transfer modal (supports Reserve, A Mess, C Mess, D Mess -> any of the other 3)
  const [transferState, setTransferState] = useState<{
    product: ProductWithStock;
    source: StockLocation;
    available: number;
  } | null>(null);
  const [allocations, setAllocations] = useState<Record<string, string>>({});
  const [transferReason, setTransferReason] = useState("");
  const [savingTransfer, setSavingTransfer] = useState(false);

  // Add stock to Reserve modal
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
      setError("Could not load inventory data.");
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
        setError(data.error || "Failed to reset inventory.");
        return;
      }
      await loadData();
    } catch {
      setError("Network error while resetting inventory.");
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
      setError("Network error while loading sample inventory.");
    } finally {
      setSeeding(false);
    }
  }

  function openTransferModal(
    product: ProductWithStock,
    source: StockLocation
  ) {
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
        setError(data.error || "Failed to transfer stock.");
        return;
      }
      setTransferState(null);
      await loadData();
    } catch {
      setError("Network error while transferring stock.");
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
        setError(data.error || "Failed to add stock to Reserve.");
        return;
      }
      setAddReserveProduct(null);
      await loadData();
    } catch {
      setError("Network error while adding to Reserve.");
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

  // Compute low/out-of-stock alerts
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-earth-900">
            Inventory (Reserve &amp; Per Mess)
          </h1>
          <p className="mt-0.5 text-sm text-earth-600">
            Add stock into <strong>Reserve</strong> and transfer units across{" "}
            <strong>A, C, and D Mess</strong>. Tracks{" "}
            <strong>Available</strong>, <strong>Delivered</strong>, and{" "}
            <strong>Undelivered</strong> stock per SKU.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetAllToZero}
            disabled={resetting}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition disabled:opacity-50"
          >
            {resetting ? "Resetting..." : "Reset All to 0"}
          </button>
          <button
            type="button"
            onClick={loadData}
            className="btn-secondary h-9 text-xs py-0 px-3.5"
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

      {/* Sub-Tabs under Inventory */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-earth-200 bg-white p-1.5 shadow-sm w-full sm:flex sm:w-fit sm:flex-wrap sm:items-center sm:gap-1.5">
        <button
          type="button"
          onClick={() => setActiveSubTab("stock")}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 sm:px-4 text-xs font-semibold border transition ${
            activeSubTab === "stock"
              ? "bg-terracotta-600 border-terracotta-600 text-white shadow-sm"
              : "bg-cream border-earth-200 text-earth-700 hover:bg-earth-100"
          }`}
        >
          <Boxes className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Stock &amp; Transfers</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("sales")}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 sm:px-4 text-xs font-semibold border transition ${
            activeSubTab === "sales"
              ? "bg-terracotta-600 border-terracotta-600 text-white shadow-sm"
              : "bg-cream border-earth-200 text-earth-700 hover:bg-earth-100"
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate tabular-nums">
            Units Sold ({salesSummary.totals.sold}/{salesSummary.totals.totalAdded})
          </span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {activeSubTab === "sales" ? (
        <div className="space-y-5">
          {/* Overall Sold Summary Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="flex flex-col justify-between rounded-2xl border border-terracotta-200 bg-terracotta-50/60 p-4 sm:p-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-800">
                  Total Units Sold
                </p>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                  <p className="text-2xl font-bold tabular-nums leading-none text-terracotta-900">
                    {salesSummary.totals.sold}
                    <span className="text-sm font-semibold text-terracotta-700">
                      {" "}
                      / {salesSummary.totals.totalAdded}
                    </span>
                  </p>
                  <span className="rounded-full bg-terracotta-600 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                    {salesSummary.totalPercent.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-terracotta-200/70">
                <div
                  className="h-full rounded-full bg-terracotta-600 transition-all"
                  style={{ width: `${salesSummary.totalPercent}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                  Delivered
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums leading-none text-emerald-900">
                  {salesSummary.totals.delivered}
                </p>
              </div>
              <p className="mt-3 text-[11px] text-emerald-700">
                Handed over at mess stalls
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                  Undelivered
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums leading-none text-amber-900">
                  {salesSummary.totals.undelivered}
                </p>
              </div>
              <p className="mt-3 text-[11px] text-amber-700">
                Ordered &amp; pending pickup
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-earth-200 bg-white p-4 sm:p-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-earth-600">
                  Remaining Unsold
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums leading-none text-earth-900">
                  {Math.max(0, salesSummary.totals.totalAdded - salesSummary.totals.sold)}
                </p>
              </div>
              <p className="mt-3 text-[11px] text-earth-600">
                Out of {salesSummary.totals.totalAdded} total added
              </p>
            </div>
          </div>

          {/* Mobile Units Sold Cards */}
          <div className="space-y-3 md:hidden">
            {salesSummary.rows.map((row) => (
              <div
                key={row.id}
                className="rounded-2xl border border-earth-200 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block rounded bg-earth-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-earth-700">
                      {row.id}
                    </span>
                    <p className="mt-1 font-semibold text-sm text-earth-900 break-words">
                      {row.name}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-terracotta-600 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-white">
                    {row.percent.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-earth-100">
                  <div
                    className="h-full rounded-full bg-terracotta-600"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-emerald-800">
                      Delivered
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-emerald-900 text-sm">
                      {row.delivered}
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200/70 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-amber-800">
                      Undelivered
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-amber-900 text-sm">
                      {row.undelivered}
                    </p>
                  </div>
                  <div className="rounded-xl bg-terracotta-50 border border-terracotta-200/70 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-terracotta-800">
                      Sold
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-terracotta-900 text-sm">
                      {row.sold}
                    </p>
                  </div>
                  <div className="rounded-xl bg-cream border border-earth-200 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-earth-600">
                      Total Added
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-earth-900 text-sm">
                      {row.totalAdded}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Per-Product Units Sold Breakdown (Desktop Table) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-earth-200 bg-white shadow-sm">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-earth-200 bg-earth-100/70 text-[11px] font-semibold uppercase tracking-wider text-earth-700">
                <tr>
                  <th className="px-4 py-3">SKU / Product</th>
                  <th className="px-4 py-3 text-center">Delivered</th>
                  <th className="px-4 py-3 text-center">Undelivered</th>
                  <th className="px-4 py-3 text-center">Sold</th>
                  <th className="px-4 py-3 text-center">Total Added</th>
                  <th className="px-4 py-3 w-[220px]">% Sold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-earth-100">
                {salesSummary.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-cream/50 transition-colors">
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded bg-earth-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-earth-700">
                        {row.id}
                      </span>
                      <p className="mt-1 font-semibold text-earth-900 leading-snug">
                        {row.name}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold tabular-nums text-emerald-700">
                      {row.delivered}
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold tabular-nums text-amber-800">
                      {row.undelivered}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold tabular-nums text-terracotta-800">
                      {row.sold}
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold tabular-nums text-earth-800">
                      {row.totalAdded}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-earth-100">
                          <div
                            className="h-full rounded-full bg-terracotta-600"
                            style={{ width: `${row.percent}%` }}
                          />
                        </div>
                        <span className="w-12 text-right font-mono text-xs font-bold tabular-nums text-earth-900">
                          {row.percent.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
      {/* Low / Out of stock alert banner */}
      {alerts.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 mb-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Stock Alerts ({alerts.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {alerts.map((a) => (
              <span
                key={`${a.sku}-${a.mess}`}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                  a.available === 0
                    ? "bg-red-100 text-red-800 border border-red-200"
                    : "bg-white text-amber-900 border border-amber-200"
                }`}
              >
                <strong>{a.sku}</strong> · {a.mess}:{" "}
                {a.available === 0 ? "OUT OF STOCK" : `${a.available} left`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Stacked Inventory Cards (no sideways scrolling) */}
      <div className="space-y-4 md:hidden">
        {products.length === 0 && !loading ? (
          <div className="rounded-2xl border border-earth-200 bg-white px-4 py-10 text-center shadow-sm">
            <p className="text-sm font-semibold text-earth-900">
              No inventory items found in the database yet.
            </p>
            <p className="mt-1 text-xs text-earth-600">
              Click below to insert 6 sample SHG products across A, C, and D Mess.
            </p>
            <button
              type="button"
              onClick={handleSeedSample}
              disabled={seeding}
              className="btn-primary mt-4 text-xs py-2"
            >
              {seeding
                ? "Adding Sample Items..."
                : "Load Sample Inventory (6 SKUs)"}
            </button>
          </div>
        ) : (
          products.map((product) => {
            const aggAvail =
              product.reserve +
              MESSES.reduce((s, m) => s + product.stock[m].available, 0);
            const aggDelivered = MESSES.reduce(
              (s, m) => s + product.stock[m].delivered,
              0
            );
            const aggUndelivered = MESSES.reduce(
              (s, m) => s + (product.stock[m].not_delivered ?? 0),
              0
            );

            return (
              <div
                key={product.id}
                className="overflow-hidden rounded-2xl border border-earth-200 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="border-b border-earth-100 pb-2.5">
                  <span className="inline-block rounded bg-earth-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-earth-700">
                    {product.id}
                  </span>
                  <h3 className="mt-1 font-semibold text-sm text-earth-900 leading-snug">
                    {product.name}
                  </h3>
                </div>

                {/* Reserve Card */}
                <div className="rounded-xl border border-earth-200 bg-cream p-3 space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-earth-700">
                      Reserve
                    </p>
                    <p className="text-[10px] font-medium text-earth-600">
                      Central stock
                    </p>
                  </div>
                  <p className="text-xl font-bold tabular-nums leading-none text-earth-900">
                    {product.reserve}{" "}
                    <span className="text-[10px] font-semibold uppercase text-earth-600">
                      avail
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openAddReserveModal(product)}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-earth-200 bg-white px-2.5 text-xs font-semibold text-earth-800 hover:bg-earth-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => openTransferModal(product, "Reserve")}
                      disabled={product.reserve <= 0}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-terracotta-600 px-2.5 text-xs font-semibold text-white hover:bg-terracotta-700 disabled:opacity-40"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      Transfer
                    </button>
                  </div>
                </div>

                {/* 2×2 Uniform Grid: A Mess, C Mess, D Mess, Aggregate Total */}
                <div className="grid grid-cols-2 gap-2.5">
                  {MESSES.map((m) => {
                    const cell = product.stock[m];
                    const isOut = cell.available === 0;
                    const isLow =
                      cell.available > 0 &&
                      cell.available <= product.low_stock_threshold;

                    return (
                      <div
                        key={m}
                        className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 ${
                          isOut
                            ? "border-red-200 bg-red-50/70"
                            : isLow
                            ? "border-amber-200 bg-amber-50/70"
                            : "border-earth-200 bg-white"
                        }`}
                      >
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-earth-700">
                            {m}
                          </p>
                          <p
                            className={`mt-1 text-xl font-bold tabular-nums leading-none ${
                              isOut
                                ? "text-red-700"
                                : isLow
                                ? "text-amber-800"
                                : "text-earth-900"
                            }`}
                          >
                            {cell.available}{" "}
                            <span className="text-[10px] font-semibold uppercase text-earth-600">
                              avail
                            </span>
                          </p>
                          <p className="mt-1.5 text-[10px] tabular-nums text-earth-600 whitespace-nowrap">
                            Del: <strong className="text-emerald-700">{cell.delivered}</strong>
                            <span className="mx-1 text-earth-200">|</span>
                            Undel: <strong className="text-amber-700">{cell.not_delivered ?? 0}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openTransferModal(product, m)}
                          disabled={cell.available <= 0}
                          className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-earth-200 bg-white px-2 text-[11px] font-semibold text-earth-800 hover:bg-earth-100 disabled:opacity-40"
                        >
                          <ArrowRightLeft className="h-3 w-3" />
                          Transfer
                        </button>
                      </div>
                    );
                  })}

                  <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-terracotta-200 bg-terracotta-50/60 p-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-terracotta-800">
                        Total
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums leading-none text-terracotta-900">
                        {aggAvail}{" "}
                        <span className="text-[10px] font-semibold uppercase text-terracotta-700">
                          avail
                        </span>
                      </p>
                      <p className="mt-1.5 text-[10px] tabular-nums text-earth-600 whitespace-nowrap">
                        Del: <strong className="text-emerald-700">{aggDelivered}</strong>
                        <span className="mx-1 text-terracotta-200">|</span>
                        Undel: <strong className="text-amber-700">{aggUndelivered}</strong>
                      </p>
                    </div>
                    <div className="inline-flex h-8 w-full items-center justify-center rounded-lg bg-terracotta-100/80 text-[10px] font-semibold uppercase tracking-wide text-terracotta-800">
                      All Locations
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* SKU × Reserve × Mess Table (Desktop) */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-earth-200 bg-white shadow-sm">
        <table className="w-full min-w-[960px] table-fixed text-left text-sm">
          <thead className="border-b border-earth-200 bg-earth-100/70 text-[11px] font-semibold uppercase tracking-wider text-earth-700">
            <tr>
              <th className="w-[22%] px-4 py-3">SKU / Product</th>
              <th className="w-[15.6%] px-2.5 py-3 text-center bg-cream text-earth-900">
                Reserve
              </th>
              {MESSES.map((m) => (
                <th key={m} className="w-[15.6%] px-2.5 py-3 text-center">
                  {m}
                </th>
              ))}
              <th className="w-[15.6%] px-2.5 py-3 text-center bg-terracotta-50/80 text-terracotta-900">
                Aggregate Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-earth-100">
            {products.length === 0 && !loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center">
                  <p className="text-sm font-semibold text-earth-900">
                    No inventory items found in the database yet.
                  </p>
                  <p className="mt-1 text-xs text-earth-600">
                    Click below to insert 6 sample SHG products across A, C, and
                    D Mess (or run <code>supabase/schema.sql</code> in Supabase).
                  </p>
                  <button
                    type="button"
                    onClick={handleSeedSample}
                    disabled={seeding}
                    className="btn-primary mt-4 text-xs py-2"
                  >
                    {seeding
                      ? "Adding Sample Items..."
                      : "Load Sample Inventory (6 SKUs)"}
                  </button>
                </td>
              </tr>
            ) : null}
            {products.map((product) => {
              const aggAvail =
                product.reserve +
                MESSES.reduce((s, m) => s + product.stock[m].available, 0);
              const aggDelivered = MESSES.reduce(
                (s, m) => s + product.stock[m].delivered,
                0
              );
              const aggUndelivered = MESSES.reduce(
                (s, m) => s + (product.stock[m].not_delivered ?? 0),
                0
              );

              return (
                <tr key={product.id} className="align-middle hover:bg-cream/40 transition-colors">
                  <td className="px-4 py-3">
                    <span className="inline-block rounded bg-earth-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-earth-700">
                      {product.id}
                    </span>
                    <p className="mt-1 font-semibold text-sm text-earth-900 leading-snug">
                      {product.name}
                    </p>
                  </td>

                  {/* Reserve Column */}
                  <td className="px-2.5 py-3 bg-cream/60">
                    <div className="flex h-[116px] w-full flex-col items-center justify-between rounded-xl border border-earth-200 bg-white p-3 text-center">
                      <div className="flex items-baseline justify-center gap-1">
                        <span className="text-2xl font-bold tabular-nums leading-none text-earth-900">
                          {product.reserve}
                        </span>
                        <span className="text-[10px] font-semibold uppercase text-earth-600">
                          avail
                        </span>
                      </div>
                      <div className="flex h-5 items-center justify-center text-[11px] font-medium text-earth-600 whitespace-nowrap">
                        Central stock
                      </div>
                      <div className="grid w-full grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => openAddReserveModal(product)}
                          className="inline-flex h-7 items-center justify-center gap-0.5 rounded-lg border border-earth-200 bg-cream px-1.5 text-[11px] font-semibold text-earth-800 hover:bg-earth-100 transition"
                          title="Add new stock to Reserve"
                        >
                          <Plus className="h-3 w-3 shrink-0" />
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => openTransferModal(product, "Reserve")}
                          disabled={product.reserve <= 0}
                          className="inline-flex h-7 items-center justify-center gap-1 rounded-lg bg-terracotta-600 px-1.5 text-[11px] font-semibold text-white hover:bg-terracotta-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Transfer from Reserve to A, C, D Mess"
                        >
                          <ArrowRightLeft className="h-3 w-3 shrink-0" />
                          Move
                        </button>
                      </div>
                    </div>
                  </td>

                  {/* A, C, D Mess Columns */}
                  {MESSES.map((m) => {
                    const cell = product.stock[m];
                    const isOut = cell.available === 0;
                    const isLow =
                      cell.available > 0 &&
                      cell.available <= product.low_stock_threshold;

                    return (
                      <td key={m} className="px-2.5 py-3">
                        <div
                          className={`flex h-[116px] w-full flex-col items-center justify-between rounded-xl border p-3 text-center ${
                            isOut
                              ? "border-red-200 bg-red-50/70"
                              : isLow
                              ? "border-amber-200 bg-amber-50/70"
                              : "border-earth-200 bg-white"
                          }`}
                        >
                          <div className="flex items-baseline justify-center gap-1">
                            <span
                              className={`text-2xl font-bold tabular-nums leading-none ${
                                isOut
                                  ? "text-red-700"
                                  : isLow
                                  ? "text-amber-800"
                                  : "text-earth-900"
                              }`}
                            >
                              {cell.available}
                            </span>
                            <span className="text-[10px] font-semibold uppercase text-earth-600">
                              avail
                            </span>
                          </div>
                          <div className="flex h-5 items-center justify-center gap-1.5 text-[11px] tabular-nums text-earth-600 whitespace-nowrap">
                            <span>
                              Del: <strong className="text-emerald-700">{cell.delivered}</strong>
                            </span>
                            <span className="text-earth-200">|</span>
                            <span>
                              Undel: <strong className="text-amber-700">{cell.not_delivered ?? 0}</strong>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openTransferModal(product, m)}
                            disabled={cell.available <= 0}
                            className="inline-flex h-7 w-full items-center justify-center gap-1 rounded-lg border border-earth-200 bg-white/90 px-2 text-[11px] font-semibold text-earth-800 hover:bg-earth-100 transition disabled:opacity-40 disabled:cursor-not-allowed"
                            title={`Transfer from ${m} to Reserve or another mess`}
                          >
                            <ArrowRightLeft className="h-3 w-3 shrink-0" />
                            Transfer
                          </button>
                        </div>
                      </td>
                    );
                  })}

                  {/* Aggregate Total Column */}
                  <td className="px-2.5 py-3 bg-terracotta-50/30">
                    <div className="flex h-[116px] w-full flex-col items-center justify-between rounded-xl border border-terracotta-200 bg-white p-3 text-center">
                      <div className="flex items-baseline justify-center gap-1">
                        <span className="text-2xl font-bold tabular-nums leading-none text-terracotta-900">
                          {aggAvail}
                        </span>
                        <span className="text-[10px] font-semibold uppercase text-terracotta-700">
                          avail
                        </span>
                      </div>
                      <div className="flex h-5 items-center justify-center gap-1.5 text-[11px] tabular-nums text-earth-600 whitespace-nowrap">
                        <span>
                          Del: <strong className="text-emerald-700">{aggDelivered}</strong>
                        </span>
                        <span className="text-terracotta-200">|</span>
                        <span>
                          Undel: <strong className="text-amber-700">{aggUndelivered}</strong>
                        </span>
                      </div>
                      <div className="inline-flex h-7 w-full items-center justify-center rounded-lg bg-terracotta-100/70 text-[10px] font-semibold uppercase tracking-wide text-terracotta-800">
                        All Locations
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Excel-style Audit History Table */}
      <div className="rounded-2xl border border-earth-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-earth-200 bg-earth-100/60 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <GitCommitHorizontal className="h-4 w-4 text-terracotta-700" />
            <h2 className="font-semibold text-sm text-earth-900">
              Inventory Change History (Audit Log)
            </h2>
          </div>
          <span className="text-[11px] font-medium text-earth-600">
            {history.length} record{history.length === 1 ? "" : "s"}
          </span>
        </div>

        {history.length === 0 ? (
          <p className="p-6 text-sm text-earth-600">
            No inventory transfers or reserve additions recorded yet.
          </p>
        ) : (
          <>
          {/* Mobile Audit Log Cards */}
          <div className="divide-y divide-earth-200/70 md:hidden">
            {history.map((entry) => {
              const diff = entry.new_value - entry.old_value;
              return (
                <div key={entry.id} className="p-4 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-terracotta-800">
                        {entry.changed_by}
                      </p>
                      <p className="text-[10px] text-earth-600">
                        {formatDateTime(entry.created_at)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                        diff > 0
                          ? "bg-emerald-100 text-emerald-800"
                          : diff < 0
                          ? "bg-amber-100 text-amber-900"
                          : "bg-earth-100 text-earth-700"
                      }`}
                    >
                      {diff > 0 ? `+${diff}` : diff}
                    </span>
                  </div>
                  <p className="font-medium text-earth-900 break-words">
                    <span className="font-mono text-[11px] text-earth-600 mr-1">
                      {entry.product_id}
                    </span>
                    {entry.product_name}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-earth-700">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 font-semibold ${
                        entry.mess === "Reserve"
                          ? "bg-cream border border-earth-200 text-earth-900"
                          : "bg-earth-100 text-earth-800"
                      }`}
                    >
                      {entry.mess}
                    </span>
                    <span className="font-mono">
                      {entry.old_value} → <strong>{entry.new_value}</strong>
                    </span>
                  </div>
                  {entry.reason && (
                    <p className="text-[11px] text-earth-600 break-words">
                      {entry.reason}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Audit Log Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="border-b border-earth-200 bg-earth-100/70 text-[11px] font-semibold uppercase tracking-wider text-earth-700">
                <tr>
                  <th className="px-4 py-3 border-r border-earth-200/70">Changed By</th>
                  <th className="px-4 py-3 border-r border-earth-200/70">Date &amp; Time</th>
                  <th className="px-4 py-3 border-r border-earth-200/70">SKU</th>
                  <th className="px-4 py-3 border-r border-earth-200/70">Product</th>
                  <th className="px-4 py-3 border-r border-earth-200/70">Location</th>
                  <th className="px-4 py-3 border-r border-earth-200/70 text-right">Old Qty</th>
                  <th className="px-4 py-3 border-r border-earth-200/70 text-right">New Qty</th>
                  <th className="px-4 py-3 border-r border-earth-200/70 text-center">Change</th>
                  <th className="px-4 py-3">Details / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-earth-200/70">
                {history.map((entry) => {
                  const diff = entry.new_value - entry.old_value;
                  return (
                    <tr key={entry.id} className="hover:bg-cream/60">
                      <td className="px-4 py-2.5 border-r border-earth-200/50 font-semibold text-terracotta-800 whitespace-nowrap">
                        {entry.changed_by}
                      </td>
                      <td className="px-4 py-2.5 border-r border-earth-200/50 text-earth-600 whitespace-nowrap">
                        {formatDateTime(entry.created_at)}
                      </td>
                      <td className="px-4 py-2.5 border-r border-earth-200/50 font-mono font-semibold text-earth-800 whitespace-nowrap">
                        {entry.product_id}
                      </td>
                      <td className="px-4 py-2.5 border-r border-earth-200/50 font-medium text-earth-900 min-w-[160px]">
                        {entry.product_name}
                      </td>
                      <td className="px-4 py-2.5 border-r border-earth-200/50 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            entry.mess === "Reserve"
                              ? "bg-cream border border-earth-200 text-earth-900"
                              : "bg-earth-100 text-earth-800"
                          }`}
                        >
                          {entry.mess}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 border-r border-earth-200/50 text-right font-mono text-earth-600">
                        {entry.old_value}
                      </td>
                      <td className="px-4 py-2.5 border-r border-earth-200/50 text-right font-mono font-bold text-earth-900">
                        {entry.new_value}
                      </td>
                      <td className="px-4 py-2.5 border-r border-earth-200/50 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                            diff > 0
                              ? "bg-emerald-100 text-emerald-800"
                              : diff < 0
                              ? "bg-amber-100 text-amber-900"
                              : "bg-earth-100 text-earth-700"
                          }`}
                        >
                          {diff > 0 ? `+${diff}` : diff}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-earth-700 min-w-[180px]">
                        {entry.reason || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
        </>
      )}

      {/* Transfer Between Reserve / A / C / D Mess Modal */}
      {transferState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-earth-900/50 p-3 sm:p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-earth-200 bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-earth-900">
                  Transfer from {transferState.source}
                </h3>
                <p className="mt-1 text-xs text-earth-600">
                  {transferState.product.id} — {transferState.product.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTransferState(null)}
                className="rounded-lg p-1 text-earth-600 hover:bg-earth-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmTransfer} className="mt-5 space-y-4">
              <div className="rounded-xl bg-saffron-50 p-3 text-xs text-earth-800 border border-saffron-200 flex items-center justify-between">
                <span>
                  Available in {transferState.source}:{" "}
                  <strong className="text-base">{transferState.available}</strong>
                </span>
                <span>
                  Remaining after transfer:{" "}
                  <strong
                    className={
                      transferState.available - transferSum < 0
                        ? "text-red-700"
                        : "text-emerald-700"
                    }
                  >
                    {transferState.available - transferSum}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {transferTargets.map((loc) => (
                  <div key={loc}>
                    <label className="mb-1 block text-xs font-semibold text-earth-700">
                      To {loc}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={transferState.available}
                      className="input-field font-mono text-center"
                      value={allocations[loc] ?? "0"}
                      onChange={(e) =>
                        setAllocations((prev) => ({
                          ...prev,
                          [loc]: e.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Note / Reason (optional)
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder="e.g. Stall rebalancing"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTransferState(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    savingTransfer ||
                    transferSum <= 0 ||
                    transferSum > transferState.available
                  }
                  className="btn-primary"
                >
                  {savingTransfer
                    ? "Transferring..."
                    : `Transfer ${transferSum} Unit${transferSum === 1 ? "" : "s"}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Stock to Reserve Modal */}
      {addReserveProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-earth-900/50 p-3 sm:p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-earth-200 bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-earth-900">
                  Add Stock to Reserve
                </h3>
                <p className="mt-1 text-xs text-earth-600">
                  {addReserveProduct.id} — {addReserveProduct.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddReserveProduct(null)}
                className="rounded-lg p-1 text-earth-600 hover:bg-earth-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAddReserve} className="mt-5 space-y-4">
              <div className="rounded-xl bg-cream p-3 text-xs text-earth-700 border border-earth-200">
                Current Reserve: <strong>{addReserveProduct.reserve}</strong>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Quantity to Add
                </label>
                <input
                  type="number"
                  min={1}
                  className="input-field font-mono"
                  value={addQty}
                  onChange={(e) => setAddQty(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Note / Reason (optional)
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={addReason}
                  onChange={(e) => setAddReason(e.target.value)}
                  placeholder="e.g. Received new batch from SHG"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddReserveProduct(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAdd}
                  className="btn-primary"
                >
                  {savingAdd ? "Adding..." : "Add to Reserve"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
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
