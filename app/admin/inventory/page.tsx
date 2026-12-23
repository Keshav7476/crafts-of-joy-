"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  GitCommitHorizontal,
  Plus,
  RefreshCw,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import {
  Alert,
  Badge,
  Button,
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
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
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
          <h1 className="font-display text-3xl text-wood-900">
            Inventory (Reserve &amp; Per Mess)
          </h1>
          <p className="text-sm text-wood-700">
            Add new stock into <strong>Reserve</strong>, then transfer units to{" "}
            <strong>A, C, and D Mess</strong>. Tracks <strong>Total</strong>,{" "}
            <strong>Delivered</strong>, and <strong>Available</strong> stock per SKU.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadData} loading={loading}>
          {!loading && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          Refresh
        </Button>
      </div>

      {/* Low / Out of stock alert banner */}
      {alerts.length > 0 && (
        <SolidPanel className="p-4 border-warning bg-warning/15">
          <div className="flex items-center gap-2 text-sm font-medium text-wood-900 mb-2">
            <AlertTriangle className="h-4 w-4 text-wood-900" aria-hidden="true" />
            Stock Alerts ({alerts.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {alerts.map((a) => (
              <Badge
                key={`${a.sku}-${a.mess}`}
                variant={a.available === 0 ? "danger" : "warning"}
              >
                <strong>{a.sku}</strong> · {a.mess}:{" "}
                {a.available === 0 ? "OUT OF STOCK" : `${a.available} left`}
              </Badge>
            ))}
          </div>
        </SolidPanel>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {/* SKU × Reserve × Mess Table */}
      <Table>
        <TableHead>
          <tr>
            <TableHeaderCell>SKU / Product</TableHeaderCell>
            <TableHeaderCell className="text-center bg-lavender-100/70 text-wood-900">
              Reserve
            </TableHeaderCell>
            {MESSES.map((m) => (
              <TableHeaderCell key={m} className="text-center">
                {m}
              </TableHeaderCell>
            ))}
            <TableHeaderCell className="text-center bg-sakura-100 text-wood-900">
              Aggregate Total
            </TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {products.length === 0 && !loading ? (
            <TableRow>
              <TableCell colSpan={6} className="py-10 text-center">
                <p className="text-sm font-medium text-wood-900">
                  No inventory items found in the database yet.
                </p>
                <p className="mt-1 text-xs text-wood-700">
                  Click below to insert 6 sample SHG products across A, C, and
                  D Mess (or run <code>supabase/schema.sql</code> in Supabase).
                </p>
                <Button
                  size="sm"
                  loading={seeding}
                  onClick={handleSeedSample}
                  className="mt-4"
                >
                  {seeding
                    ? "Adding Sample Items..."
                    : "Load Sample Inventory (6 SKUs)"}
                </Button>
              </TableCell>
            </TableRow>
          ) : null}
          {products.map((product) => {
            const aggTotal = MESSES.reduce(
              (s, m) => s + product.stock[m].total,
              0
            );
            const aggSold = MESSES.reduce(
              (s, m) => s + product.stock[m].reserved,
              0
            );
            const aggAvail = Math.max(0, aggTotal - aggSold);

            return (
              <TableRow key={product.id}>
                <TableCell>
                  <span className="font-mono text-xs font-medium text-wood-700">
                    {product.id}
                  </span>
                  <p className="font-medium text-wood-900">{product.name}</p>
                </TableCell>

                {/* Reserve Column */}
                <TableCell className="text-center bg-lavender-100/35">
                  <div className="inline-flex flex-col items-center rounded-2xl border border-lavender-300 bg-white px-3 py-2.5 min-w-[152px]">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-lg font-semibold text-wood-900">
                        {product.reserve}
                      </span>
                      <span className="text-[10px] font-semibold uppercase text-wood-700">
                        in reserve
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openAddReserveModal(product)}
                        className="px-2.5 py-1"
                        title="Add new stock to Reserve"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        Add
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => openTransferModal(product, "Reserve")}
                        disabled={product.reserve <= 0}
                        className="px-2.5 py-1"
                        title="Transfer from Reserve to A, C, D Mess"
                      >
                        <ArrowRightLeft className="h-3 w-3" aria-hidden="true" />
                        Transfer
                      </Button>
                    </div>
                  </div>
                </TableCell>

                {/* A, C, D Mess Columns */}
                {MESSES.map((m) => {
                  const cell = product.stock[m];
                  const isOut = cell.available === 0;
                  const isLow =
                    cell.available > 0 &&
                    cell.available <= product.low_stock_threshold;

                  return (
                    <TableCell key={m} className="text-center">
                      <div
                        className={`inline-flex flex-col items-center rounded-2xl border px-3 py-2.5 min-w-[126px] ${
                          isOut
                            ? "border-danger/40 bg-danger/5"
                            : isLow
                            ? "border-warning bg-warning/15"
                            : "border-wood-200 bg-white"
                        }`}
                      >
                        <div className="flex items-baseline gap-1.5">
                          <span
                            className={`text-base font-semibold ${
                              isOut ? "text-danger" : "text-wood-900"
                            }`}
                          >
                            {cell.available}
                          </span>
                          <span className="text-[10px] font-semibold uppercase text-wood-700">
                            avail
                          </span>
                        </div>
                        <p className="text-[11px] text-wood-700">
                          Total: {cell.total} · Delivered: {cell.reserved}
                        </p>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openTransferModal(product, m)}
                          disabled={cell.available <= 0}
                          className="mt-2 px-2.5 py-1"
                          title={`Transfer from ${m} to Reserve or another mess`}
                        >
                          <ArrowRightLeft className="h-3 w-3" aria-hidden="true" />
                          Transfer
                        </Button>
                      </div>
                    </TableCell>
                  );
                })}

                <TableCell className="text-center bg-sakura-100/50">
                  <p className="text-base font-semibold text-wood-900">
                    {aggAvail} avail
                  </p>
                  <p className="text-[11px] text-wood-700">
                    Total: {aggTotal} · Delivered: {aggSold}
                  </p>
                  <p className="text-[10px] text-wood-700 mt-0.5">
                    + {product.reserve} in Reserve
                  </p>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Excel-style Audit History Table */}
      <SolidPanel className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-wood-200 bg-wood-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <GitCommitHorizontal className="h-4 w-4 text-sakura-600" aria-hidden="true" />
            <h2 className="font-medium text-sm text-wood-900">
              Inventory Change History (Audit Log)
            </h2>
          </div>
          <span className="text-[11px] font-medium text-wood-700">
            {history.length} record{history.length === 1 ? "" : "s"}
          </span>
        </div>

        {history.length === 0 ? (
          <p className="p-6 text-sm text-wood-700">
            No inventory transfers or reserve additions recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto bg-white">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="border-b border-wood-200 bg-wood-100/70 text-[11px] font-semibold uppercase tracking-wider text-wood-700">
                <tr>
                  <th className="px-4 py-3 border-r border-wood-200/70">Changed By</th>
                  <th className="px-4 py-3 border-r border-wood-200/70">Date &amp; Time</th>
                  <th className="px-4 py-3 border-r border-wood-200/70">SKU</th>
                  <th className="px-4 py-3 border-r border-wood-200/70">Product</th>
                  <th className="px-4 py-3 border-r border-wood-200/70">Location</th>
                  <th className="px-4 py-3 border-r border-wood-200/70 text-right">Old Qty</th>
                  <th className="px-4 py-3 border-r border-wood-200/70 text-right">New Qty</th>
                  <th className="px-4 py-3 border-r border-wood-200/70 text-center">Change</th>
                  <th className="px-4 py-3">Details / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-wood-200/70">
                {history.map((entry) => {
                  const diff = entry.new_value - entry.old_value;
                  return (
                    <tr key={entry.id} className="hover:bg-cream">
                      <td className="px-4 py-2.5 border-r border-wood-200/50 font-semibold text-sakura-600 whitespace-nowrap">
                        {entry.changed_by}
                      </td>
                      <td className="px-4 py-2.5 border-r border-wood-200/50 text-wood-700 whitespace-nowrap">
                        {formatDateTime(entry.created_at)}
                      </td>
                      <td className="px-4 py-2.5 border-r border-wood-200/50 font-mono font-semibold text-wood-900 whitespace-nowrap">
                        {entry.product_id}
                      </td>
                      <td className="px-4 py-2.5 border-r border-wood-200/50 font-medium text-wood-900 min-w-[160px]">
                        {entry.product_name}
                      </td>
                      <td className="px-4 py-2.5 border-r border-wood-200/50 whitespace-nowrap">
                        <Badge
                          variant={entry.mess === "Reserve" ? "lavender" : "neutral"}
                          className="text-[11px] px-2.5"
                        >
                          {entry.mess}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 border-r border-wood-200/50 text-right font-mono text-wood-700">
                        {entry.old_value}
                      </td>
                      <td className="px-4 py-2.5 border-r border-wood-200/50 text-right font-mono font-semibold text-wood-900">
                        {entry.new_value}
                      </td>
                      <td className="px-4 py-2.5 border-r border-wood-200/50 text-center whitespace-nowrap">
                        <Badge
                          variant={diff > 0 ? "success" : diff < 0 ? "warning" : "neutral"}
                          className="font-mono text-[11px] px-2"
                        >
                          {diff > 0 ? `+${diff}` : diff}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-wood-700 min-w-[180px]">
                        {entry.reason || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SolidPanel>

      {/* Transfer Modal */}
      <Modal
        open={Boolean(transferState)}
        onClose={() => setTransferState(null)}
        surface="solid"
        title={transferState ? `Transfer from ${transferState.source}` : ""}
        subtitle={
          transferState
            ? `${transferState.product.id} — ${transferState.product.name}`
            : ""
        }
      >
        {transferState && (
          <form onSubmit={handleConfirmTransfer} className="space-y-4">
            <div className="rounded-2xl bg-lavender-100 p-3 text-xs text-wood-900 border border-lavender-300 flex items-center justify-between">
              <span>
                Available in {transferState.source}:{" "}
                <strong className="text-base">{transferState.available}</strong>
              </span>
              <span>
                Remaining after transfer:{" "}
                <strong
                  className={
                    transferState.available - transferSum < 0
                      ? "text-danger"
                      : "text-success"
                  }
                >
                  {transferState.available - transferSum}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {transferTargets.map((loc) => (
                <Input
                  key={loc}
                  label={`To ${loc}`}
                  type="number"
                  min={0}
                  max={transferState.available}
                  className="font-mono text-center"
                  value={allocations[loc] ?? "0"}
                  onChange={(e) =>
                    setAllocations((prev) => ({
                      ...prev,
                      [loc]: e.target.value,
                    }))
                  }
                />
              ))}
            </div>

            <Input
              label="Note / Reason (optional)"
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="e.g. Stall rebalancing"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setTransferState(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                loading={savingTransfer}
                disabled={
                  transferSum <= 0 || transferSum > transferState.available
                }
              >
                {savingTransfer
                  ? "Transferring..."
                  : `Transfer ${transferSum} Unit${transferSum === 1 ? "" : "s"}`}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Stock to Reserve Modal */}
      <Modal
        open={Boolean(addReserveProduct)}
        onClose={() => setAddReserveProduct(null)}
        surface="solid"
        title="Add Stock to Reserve"
        subtitle={
          addReserveProduct
            ? `${addReserveProduct.id} — ${addReserveProduct.name}`
            : ""
        }
      >
        {addReserveProduct && (
          <form onSubmit={handleConfirmAddReserve} className="space-y-4">
            <div className="rounded-2xl bg-white p-3 text-xs text-wood-700 border border-wood-200">
              Current Reserve: <strong className="text-wood-900">{addReserveProduct.reserve}</strong>
            </div>

            <Input
              label="Quantity to Add"
              type="number"
              min={1}
              className="font-mono"
              value={addQty}
              onChange={(e) => setAddQty(e.target.value)}
              required
            />

            <Input
              label="Note / Reason (optional)"
              value={addReason}
              onChange={(e) => setAddReason(e.target.value)}
              placeholder="e.g. Received new batch from SHG"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setAddReserveProduct(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={savingAdd}>
                {savingAdd ? "Adding..." : "Add to Reserve"}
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
