"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Edit3,
  GitCommitHorizontal,
  RefreshCw,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { MESSES, formatDateTime } from "@/lib/constants";
import {
  InventoryHistoryEntry,
  MessName,
  ProductWithStock,
} from "@/lib/types";

interface PendingEdit {
  product: ProductWithStock;
  mess: MessName;
  oldTotal: number;
  reserved: number;
}

function InventoryContent() {
  const [products, setProducts] = useState<ProductWithStock[]>([]);
  const [history, setHistory] = useState<InventoryHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");

  // Edit confirmation modal state
  const [pendingEdit, setPendingEdit] = useState<PendingEdit | null>(null);
  const [newTotalInput, setNewTotalInput] = useState("");
  const [reasonInput, setReasonInput] = useState("");
  const [saving, setSaving] = useState(false);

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

  function openEditModal(product: ProductWithStock, mess: MessName) {
    const cell = product.stock[mess];
    setPendingEdit({
      product,
      mess,
      oldTotal: cell.total,
      reserved: cell.reserved,
    });
    setNewTotalInput(String(cell.total));
    setReasonInput("");
    setError("");
  }

  async function confirmStockChange(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingEdit) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: pendingEdit.product.id,
          mess: pendingEdit.mess,
          newTotal: Number(newTotalInput),
          reason: reasonInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update inventory.");
        return;
      }
      setPendingEdit(null);
      await loadData();
    } catch {
      setError("Network error while updating inventory.");
    } finally {
      setSaving(false);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-earth-900">
            Inventory (Per Mess)
          </h1>
          <p className="text-sm text-earth-600">
            Tracks <strong>Total</strong>, <strong>Reserved</strong> (pending
            delivery), and <strong>Available</strong> stock per SKU.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="btn-secondary text-xs py-2"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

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

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* SKU × Mess Table */}
      <div className="overflow-x-auto rounded-2xl border border-earth-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-earth-200 bg-earth-100/70 text-xs font-semibold uppercase tracking-wider text-earth-700">
            <tr>
              <th className="px-4 py-3.5">SKU / Product</th>
              {MESSES.map((m) => (
                <th key={m} className="px-4 py-3.5 text-center">
                  {m}
                </th>
              ))}
              <th className="px-4 py-3.5 text-center bg-terracotta-50/70 text-terracotta-900">
                Aggregate Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-earth-100">
            {products.length === 0 && !loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center">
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
                    {seeding ? "Adding Sample Items..." : "Load Sample Inventory (6 SKUs)"}
                  </button>
                </td>
              </tr>
            ) : null}
            {products.map((product) => {
              const aggTotal = MESSES.reduce(
                (s, m) => s + product.stock[m].total,
                0
              );
              const aggReserved = MESSES.reduce(
                (s, m) => s + product.stock[m].reserved,
                0
              );
              const aggAvail = Math.max(0, aggTotal - aggReserved);

              return (
                <tr key={product.id} className="hover:bg-cream/60">
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-xs font-semibold text-earth-600">
                      {product.id}
                    </span>
                    <p className="font-semibold text-earth-900">{product.name}</p>
                  </td>
                  {MESSES.map((m) => {
                    const cell = product.stock[m];
                    const isOut = cell.available === 0;
                    const isLow =
                      cell.available > 0 &&
                      cell.available <= product.low_stock_threshold;

                    return (
                      <td key={m} className="px-4 py-3 text-center">
                        <div
                          className={`inline-flex flex-col items-center rounded-xl border px-3 py-2 min-w-[116px] ${
                            isOut
                              ? "border-red-200 bg-red-50"
                              : isLow
                              ? "border-amber-200 bg-amber-50"
                              : "border-earth-200 bg-white"
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-base font-bold ${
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
                          <p className="text-[11px] text-earth-600">
                            T: {cell.total} · R: {cell.reserved}
                          </p>
                          <button
                            type="button"
                            onClick={() => openEditModal(product, m)}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-terracotta-700 hover:underline"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </button>
                        </div>
                      </td>
                    );
                  })}
                  <td className="px-4 py-3.5 text-center bg-terracotta-50/40">
                    <p className="text-base font-bold text-terracotta-900">
                      {aggAvail} avail
                    </p>
                    <p className="text-[11px] text-earth-600">
                      Total: {aggTotal} · Reserved: {aggReserved}
                    </p>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Commit-style History Log */}
      <div className="rounded-2xl border border-earth-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 border-b border-earth-200 bg-earth-100/60 px-5 py-3.5">
          <GitCommitHorizontal className="h-4 w-4 text-terracotta-700" />
          <h2 className="font-semibold text-sm text-earth-900">
            Inventory Change History (Commit Log)
          </h2>
        </div>

        {history.length === 0 ? (
          <p className="p-6 text-sm text-earth-600">
            No manual inventory edits recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-earth-100">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="text-earth-900">
                    <span className="font-semibold">{entry.changed_by}</span>{" "}
                    updated <strong>{entry.product_id}</strong> ({entry.product_name}) at{" "}
                    <span className="rounded bg-earth-100 px-1.5 py-0.5 font-medium">
                      {entry.mess}
                    </span>
                    :{" "}
                    <span className="font-mono text-red-700 line-through">
                      {entry.old_value}
                    </span>{" "}
                    →{" "}
                    <span className="font-mono font-bold text-emerald-700">
                      {entry.new_value}
                    </span>
                  </p>
                  {entry.reason && (
                    <p className="text-earth-600 italic">&ldquo;{entry.reason}&rdquo;</p>
                  )}
                </div>
                <span className="text-earth-600 whitespace-nowrap">
                  {formatDateTime(entry.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {pendingEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-earth-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-earth-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-earth-900">
                  Are you sure you want to change the inventory?
                </h3>
                <p className="mt-1 text-xs text-earth-600">
                  {pendingEdit.product.id} — {pendingEdit.product.name} (
                  {pendingEdit.mess})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingEdit(null)}
                className="rounded-lg p-1 text-earth-600 hover:bg-earth-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={confirmStockChange} className="mt-5 space-y-4">
              <div className="rounded-xl bg-cream p-3 text-xs text-earth-700 border border-earth-200">
                Current Total: <strong>{pendingEdit.oldTotal}</strong> · Currently
                Reserved: <strong>{pendingEdit.reserved}</strong>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  New Total Quantity
                </label>
                <input
                  type="number"
                  min={pendingEdit.reserved}
                  className="input-field font-mono"
                  value={newTotalInput}
                  onChange={(e) => setNewTotalInput(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-earth-700">
                  Reason (optional)
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="e.g. Restocked from SHG batch #2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingEdit(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary"
                >
                  {saving ? "Saving..." : "Confirm Change"}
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
