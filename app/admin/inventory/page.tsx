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
  Panel,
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
      setError("Could not load inventory data. Refresh to try again.");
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
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-heading font-semibold text-ink">
            Inventory
          </h1>
          <p className="mt-1 text-body text-ink-2">
            Add stock to Reserve and transfer units across A, C, and D Mess.
          </p>
        </div>
        <Button variant="quiet" onClick={loadData} loading={loading}>
          {!loading && (
            <RefreshCw className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
          )}
          Refresh stock
        </Button>
      </div>

      {/* Low / Out of stock alert banner */}
      {alerts.length > 0 && (
        <Panel className="space-y-3 p-6">
          <div className="flex items-center gap-2 text-body font-semibold text-ink">
            <AlertTriangle className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            <span>Stock alerts ({alerts.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {alerts.map((a) => (
              <Badge
                key={`${a.sku}-${a.mess}`}
                variant={a.available === 0 ? "danger" : "warning"}
              >
                {a.sku}, {a.mess}:{" "}
                {a.available === 0 ? "Out of stock" : `${a.available} left`}
              </Badge>
            ))}
          </div>
        </Panel>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {/* Mobile Inventory Cards */}
      <div className="space-y-4 md:hidden">
        {products.length === 0 && !loading ? (
          <Panel className="space-y-4 p-6 text-center">
            <p className="text-body font-semibold text-ink">
              No inventory items found yet.
            </p>
            <p className="text-small text-ink-2">
              Load 6 sample products across A, C, and D Mess to get started.
            </p>
            <Button loading={seeding} onClick={handleSeedSample}>
              {seeding ? "Adding items" : "Load sample inventory"}
            </Button>
          </Panel>
        ) : (
          products.map((product) => {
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
              <Panel key={product.id} className="space-y-4 p-6">
                <div className="border-b border-ink/[0.16] pb-3">
                  <p className="text-small text-ink-2">{product.id}</p>
                  <h2 className="font-display text-subheading font-semibold text-ink">
                    {product.name}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft p-4">
                  <div>
                    <p className="text-small font-semibold text-ink-2">Reserve</p>
                    <p className="text-subheading font-bold text-ink">
                      {product.reserve}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => openAddReserveModal(product)}
                    >
                      <Plus className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                      Add stock
                    </Button>
                    <Button
                      variant="quiet"
                      onClick={() => openTransferModal(product, "Reserve")}
                      disabled={product.reserve <= 0}
                    >
                      Transfer
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {MESSES.map((m) => {
                    const cell = product.stock[m];
                    const isOut = cell.available === 0;
                    const isLow =
                      cell.available > 0 &&
                      cell.available <= product.low_stock_threshold;

                    return (
                      <div
                        key={m}
                        className="flex flex-col justify-between gap-2 rounded-2xl bg-soft/60 p-3"
                      >
                        <div>
                          <p className="text-small font-semibold text-ink">
                            {m}
                          </p>
                          <p
                            className={`text-subheading font-bold ${
                              isOut
                                ? "text-danger-text"
                                : isLow
                                ? "text-ink"
                                : "text-ink"
                            }`}
                          >
                            {cell.available} avail
                          </p>
                          <p className="text-small text-ink-2">
                            Total {cell.total}, sold {cell.reserved}
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          onClick={() => openTransferModal(product, m)}
                          disabled={cell.available <= 0}
                          className="justify-start px-0"
                        >
                          Transfer
                        </Button>
                      </div>
                    );
                  })}

                  <div className="flex flex-col justify-center rounded-2xl bg-soft p-3">
                    <p className="text-small font-semibold text-ink">
                      All messes
                    </p>
                    <p className="text-subheading font-bold text-accent-text">
                      {aggAvail} avail
                    </p>
                    <p className="text-small text-ink-2">
                      +{product.reserve} reserve
                    </p>
                  </div>
                </div>
              </Panel>
            );
          })
        )}
      </div>

      {/* Desktop SKU x Reserve x Mess Table */}
      <Table className="hidden md:block">
        <TableHead>
          <tr>
            <TableHeaderCell>Product</TableHeaderCell>
            <TableHeaderCell className="text-center">Reserve</TableHeaderCell>
            {MESSES.map((m) => (
              <TableHeaderCell key={m} className="text-center">
                {m}
              </TableHeaderCell>
            ))}
            <TableHeaderCell className="text-center">All messes</TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {products.length === 0 && !loading ? (
            <TableRow>
              <TableCell colSpan={6} className="py-12 text-center">
                <p className="text-body font-semibold text-ink">
                  No inventory items found yet.
                </p>
                <p className="mt-1 text-small text-ink-2">
                  Insert 6 sample SHG products across A, C, and D Mess or run
                  the Supabase schema script.
                </p>
                <div className="mt-4 flex justify-center">
                  <Button loading={seeding} onClick={handleSeedSample}>
                    {seeding ? "Adding items" : "Load sample inventory"}
                  </Button>
                </div>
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
                  <p className="text-small text-ink-2">{product.id}</p>
                  <p className="font-semibold text-ink">{product.name}</p>
                </TableCell>

                <TableCell className="text-center">
                  <div className="inline-flex flex-col items-center gap-2">
                    <span className="text-subheading font-bold text-ink">
                      {product.reserve}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => openAddReserveModal(product)}
                        title="Add new stock to Reserve"
                      >
                        <Plus className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                        Add
                      </Button>
                      <Button
                        variant="quiet"
                        onClick={() => openTransferModal(product, "Reserve")}
                        disabled={product.reserve <= 0}
                        title="Transfer from Reserve to A, C, D Mess"
                      >
                        <ArrowRightLeft
                          className="h-5 w-5 stroke-[1.75]"
                          aria-hidden="true"
                        />
                        Transfer
                      </Button>
                    </div>
                  </div>
                </TableCell>

                {MESSES.map((m) => {
                  const cell = product.stock[m];
                  const isOut = cell.available === 0;
                  const isLow =
                    cell.available > 0 &&
                    cell.available <= product.low_stock_threshold;

                  return (
                    <TableCell key={m} className="text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        {isOut ? (
                          <Badge variant="danger">0 avail</Badge>
                        ) : isLow ? (
                          <Badge variant="warning">{cell.available} avail</Badge>
                        ) : (
                          <span className="text-subheading font-bold text-ink">
                            {cell.available}
                          </span>
                        )}
                        <p className="text-small text-ink-2">
                          Total {cell.total}, sold {cell.reserved}
                        </p>
                        <Button
                          variant="secondary"
                          onClick={() => openTransferModal(product, m)}
                          disabled={cell.available <= 0}
                          title={`Transfer from ${m} to Reserve or another mess`}
                        >
                          Transfer
                        </Button>
                      </div>
                    </TableCell>
                  );
                })}

                <TableCell className="text-center">
                  <p className="text-subheading font-bold text-accent-text">
                    {aggAvail} avail
                  </p>
                  <p className="text-small text-ink-2">
                    Total {aggTotal}, sold {aggSold}
                  </p>
                  <p className="text-small text-ink-2">
                    +{product.reserve} reserve
                  </p>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Audit History */}
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.16] px-6 py-4">
          <div className="flex items-center gap-2">
            <GitCommitHorizontal
              className="h-5 w-5 stroke-[1.75] text-accent-text"
              aria-hidden="true"
            />
            <h2 className="font-display text-subheading font-semibold text-ink">
              Inventory change history
            </h2>
          </div>
          <span className="text-small text-ink-2">
            {history.length} record{history.length === 1 ? "" : "s"}
          </span>
        </div>

        {history.length === 0 ? (
          <p className="p-6 text-body text-ink-2">
            No inventory transfers or reserve additions recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-small">
              <thead className="border-b border-ink/[0.16] bg-soft/60 text-small font-bold text-ink">
                <tr>
                  <th className="px-4 py-3">Changed by</th>
                  <th className="px-4 py-3">Date and time</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3 text-right">Old</th>
                  <th className="px-4 py-3 text-right">New</th>
                  <th className="px-4 py-3 text-center">Change</th>
                  <th className="px-4 py-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/[0.16]">
                {history.map((entry) => {
                  const diff = entry.new_value - entry.old_value;
                  return (
                    <tr key={entry.id} className="hover:bg-soft/30">
                      <td className="px-4 py-3 font-semibold text-accent-text whitespace-nowrap">
                        {entry.changed_by}
                      </td>
                      <td className="px-4 py-3 text-ink-2 whitespace-nowrap">
                        {formatDateTime(entry.created_at)}
                      </td>
                      <td className="px-4 py-3 text-ink min-w-[180px]">
                        <span className="font-semibold">{entry.product_id}</span>{" "}
                        {entry.product_name}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge
                          variant={entry.mess === "Reserve" ? "soft" : "neutral"}
                        >
                          {entry.mess}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right text-ink-2">
                        {entry.old_value}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink">
                        {entry.new_value}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <Badge
                          variant={
                            diff > 0 ? "success" : diff < 0 ? "warning" : "neutral"
                          }
                        >
                          {diff > 0 ? `+${diff}` : diff}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-ink-2 min-w-[180px]">
                        {entry.reason || "None"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Transfer Modal */}
      <Modal
        open={Boolean(transferState)}
        onClose={() => setTransferState(null)}
        title={transferState ? `Transfer from ${transferState.source}` : ""}
        subtitle={
          transferState
            ? `${transferState.product.id}: ${transferState.product.name}`
            : ""
        }
      >
        {transferState && (
          <form onSubmit={handleConfirmTransfer} className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-soft px-4 py-3 text-small text-ink">
              <span>
                Available: <strong>{transferState.available}</strong>
              </span>
              <span>
                Remaining:{" "}
                <strong
                  className={
                    transferState.available - transferSum < 0
                      ? "text-danger-text"
                      : "text-success-text"
                  }
                >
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
                  className="text-center"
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
              label="Reason (optional)"
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="e.g. Stall rebalancing"
            />

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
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
                  ? "Transferring"
                  : `Transfer ${transferSum} unit${transferSum === 1 ? "" : "s"}`}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Stock to Reserve Modal */}
      <Modal
        open={Boolean(addReserveProduct)}
        onClose={() => setAddReserveProduct(null)}
        title="Add stock to reserve"
        subtitle={
          addReserveProduct
            ? `${addReserveProduct.id}: ${addReserveProduct.name}`
            : ""
        }
      >
        {addReserveProduct && (
          <form onSubmit={handleConfirmAddReserve} className="space-y-4">
            <div className="rounded-2xl bg-soft px-4 py-3 text-small text-ink">
              Current reserve: <strong>{addReserveProduct.reserve}</strong>
            </div>

            <Input
              label="Quantity to add"
              type="number"
              min={1}
              value={addQty}
              onChange={(e) => setAddQty(e.target.value)}
              required
            />

            <Input
              label="Reason (optional)"
              value={addReason}
              onChange={(e) => setAddReason(e.target.value)}
              placeholder="e.g. Received new batch from SHG"
            />

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={() => setAddReserveProduct(null)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={savingAdd}>
                {savingAdd ? "Adding" : "Add to reserve"}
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
