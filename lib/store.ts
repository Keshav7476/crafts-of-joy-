import crypto from "crypto";
import {
  DEFAULT_EMAIL_TEMPLATE,
  DEFAULT_LOW_STOCK_THRESHOLD,
  MESSES,
  OTP_EXPIRY_MINUTES,
} from "./constants";
import {
  EmailLog,
  EmailTemplate,
  InventoryHistoryEntry,
  InventoryItem,
  MessName,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductWithStock,
  StockLocation,
} from "./types";
import { getSupabaseAdminClient, isSupabaseConfigured } from "./supabase";

interface MemoryStore {
  products: Product[];
  inventory: InventoryItem[];
  reserveStock: Record<string, number>;
  inventoryHistory: InventoryHistoryEntry[];
  orders: Order[];
  emailLogs: EmailLog[];
  salesOpen: boolean;
  emailTemplate: EmailTemplate;
}

const INITIAL_PRODUCTS: Product[] = [
  {
    id: "SKU-01",
    name: "Hand-Painted Terracotta Diya Set",
    description:
      "Set of 6 intricately painted clay diyas crafted and finished by local SHG women artisans.",
    category: "Home Decor",
    price: 180,
    artisan_group: "Sattari Mahila SHG",
    low_stock_threshold: DEFAULT_LOW_STOCK_THRESHOLD,
    active: true,
  },
  {
    id: "SKU-02",
    name: "Woven Bamboo Gift Basket",
    description:
      "Eco-friendly handwoven bamboo hamper lined with soft natural cotton fabric.",
    category: "Baskets",
    price: 320,
    artisan_group: "Canacona Bamboo Collective",
    low_stock_threshold: DEFAULT_LOW_STOCK_THRESHOLD,
    active: true,
  },
  {
    id: "SKU-03",
    name: "Embroidered Cotton Tote Bag",
    description:
      "Durable unbleached cotton tote featuring hand-stitched traditional Goan motifs.",
    category: "Accessories",
    price: 250,
    artisan_group: "Mapusa Craft Circle",
    low_stock_threshold: DEFAULT_LOW_STOCK_THRESHOLD,
    active: true,
  },
  {
    id: "SKU-04",
    name: "Beeswax Lavender Candle Jar",
    description:
      "Hand-poured natural beeswax candle scented with calming lavender essential oil.",
    category: "Wellness",
    price: 220,
    artisan_group: "Ponda Women Artisans",
    low_stock_threshold: DEFAULT_LOW_STOCK_THRESHOLD,
    active: true,
  },
  {
    id: "SKU-05",
    name: "Handcrafted Jute Coaster Set",
    description:
      "Braided jute coasters (set of 4) finished with bright hand-wrapped thread borders.",
    category: "Home Decor",
    price: 150,
    artisan_group: "Bicholim Self-Help Group",
    low_stock_threshold: DEFAULT_LOW_STOCK_THRESHOLD,
    active: true,
  },
  {
    id: "SKU-06",
    name: "Macrame Keychain & Bookmark Duo",
    description:
      "Boho cotton macrame keychain paired with a matching tasselled bookmark.",
    category: "Gifts",
    price: 120,
    artisan_group: "Vasco Weaver Guild",
    low_stock_threshold: DEFAULT_LOW_STOCK_THRESHOLD,
    active: true,
  },
];

function createSeedInventory(): InventoryItem[] {
  const now = new Date().toISOString();
  const stockMatrix: Record<string, Record<MessName, number>> = {
    "SKU-01": { "A Mess": 0, "C Mess": 0, "D Mess": 0 },
    "SKU-02": { "A Mess": 0, "C Mess": 0, "D Mess": 0 },
    "SKU-03": { "A Mess": 0, "C Mess": 0, "D Mess": 0 },
    "SKU-04": { "A Mess": 0, "C Mess": 0, "D Mess": 0 },
    "SKU-05": { "A Mess": 0, "C Mess": 0, "D Mess": 0 },
    "SKU-06": { "A Mess": 0, "C Mess": 0, "D Mess": 0 },
  };
  const rows: InventoryItem[] = [];
  for (const product of INITIAL_PRODUCTS) {
    for (const mess of MESSES) {
      rows.push({
        product_id: product.id,
        mess,
        total: stockMatrix[product.id][mess],
        reserved: 0,
        updated_at: now,
      });
    }
  }
  return rows;
}

const globalForStore = globalThis as unknown as { __cojStore?: MemoryStore };

function getMemoryStore(): MemoryStore {
  if (!globalForStore.__cojStore) {
    globalForStore.__cojStore = {
      products: structuredClone(INITIAL_PRODUCTS),
      inventory: createSeedInventory(),
      reserveStock: {
        "SKU-01": 0,
        "SKU-02": 0,
        "SKU-03": 0,
        "SKU-04": 0,
        "SKU-05": 0,
        "SKU-06": 0,
      },
      inventoryHistory: [
        {
          id: "hist-init-1",
          product_id: "SKU-04",
          product_name: "Beeswax Lavender Candle Jar",
          mess: "C Mess",
          changed_by: "KESHAV",
          old_value: 8,
          new_value: 4,
          reason: "Reallocated 4 units to Day 1 display table",
          created_at: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
        },
      ],
      orders: [],
      emailLogs: [],
      salesOpen: true,
      emailTemplate: structuredClone(DEFAULT_EMAIL_TEMPLATE),
    };
  }
  return globalForStore.__cojStore;
}

function generateOrderCode(): string {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `COJ-${num}`;
}

function generateOtp(): string {
  return crypto.randomInt(100000, 999999).toString();
}

function buildProductsWithStock(
  products: Product[],
  inventory: InventoryItem[],
  reserveMap: Record<string, number> = {},
  deliveredMap: Record<string, Record<MessName, number>> = {}
): ProductWithStock[] {
  return products.map((product) => {
    const stock = {
      "A Mess": { total: 0, reserved: 0, delivered: 0, available: 0 },
      "C Mess": { total: 0, reserved: 0, delivered: 0, available: 0 },
      "D Mess": { total: 0, reserved: 0, delivered: 0, available: 0 },
    };
    for (const mess of MESSES) {
      const entry = inventory.find(
        (i) => i.product_id === product.id && i.mess === mess
      );
      const total = entry?.total ?? 0;
      const reserved = entry?.reserved ?? 0;
      const delivered = deliveredMap[product.id]?.[mess] ?? 0;
      stock[mess] = {
        total,
        reserved,
        delivered,
        available: Math.max(0, total - reserved),
      };
    }
    return {
      ...product,
      reserve: Math.max(0, Number(reserveMap[product.id] ?? 0)),
      stock,
    };
  });
}

function computeDeliveredMap(
  orders: Pick<Order, "status" | "mess" | "items">[]
): Record<string, Record<MessName, number>> {
  const map: Record<string, Record<MessName, number>> = {};
  for (const order of orders) {
    if (order.status !== "Delivered") continue;
    for (const item of order.items || []) {
      if (!map[item.product_id]) {
        map[item.product_id] = { "A Mess": 0, "C Mess": 0, "D Mess": 0 };
      }
      if (MESSES.includes(order.mess)) {
        map[item.product_id][order.mess] += item.quantity;
      }
    }
  }
  return map;
}

// ============================================================================
// Public Catalog & Settings
// ============================================================================

export async function getCatalog(): Promise<{
  products: ProductWithStock[];
  salesOpen: boolean;
  mode: "supabase" | "demo";
}> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const [prodRes, invRes, setRes, resvRes, delRes] = await Promise.all([
      sb.from("products").select("*").eq("active", true).order("id"),
      sb.from("inventory").select("*"),
      sb.from("settings").select("value").eq("key", "sales_open").maybeSingle(),
      sb.from("settings").select("value").eq("key", "reserve_stock").maybeSingle(),
      sb
        .from("orders")
        .select("status, mess, items")
        .eq("status", "Delivered"),
    ]);
    const products = (prodRes.data || []) as Product[];
    const inventory = (invRes.data || []) as InventoryItem[];
    const salesOpen =
      typeof setRes.data?.value === "boolean" ? setRes.data.value : true;
    const reserveMap =
      resvRes.data?.value && typeof resvRes.data.value === "object"
        ? (resvRes.data.value as Record<string, number>)
        : {};
    const deliveredMap = computeDeliveredMap(
      (delRes.data || []) as Pick<Order, "status" | "mess" | "items">[]
    );
    return {
      products: buildProductsWithStock(products, inventory, reserveMap, deliveredMap),
      salesOpen,
      mode: "supabase",
    };
  }

  const store = getMemoryStore();
  const deliveredMap = computeDeliveredMap(store.orders);
  return {
    products: buildProductsWithStock(
      store.products,
      store.inventory,
      store.reserveStock,
      deliveredMap
    ),
    salesOpen: store.salesOpen,
    mode: "demo",
  };
}

export async function getSalesOpen(): Promise<boolean> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data } = await sb
      .from("settings")
      .select("value")
      .eq("key", "sales_open")
      .maybeSingle();
    return typeof data?.value === "boolean" ? data.value : true;
  }
  return getMemoryStore().salesOpen;
}

export async function setSalesOpen(open: boolean): Promise<boolean> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    await sb
      .from("settings")
      .upsert({ key: "sales_open", value: open, updated_at: new Date().toISOString() });
    return open;
  }
  getMemoryStore().salesOpen = open;
  return open;
}

export async function getEmailTemplate(): Promise<EmailTemplate> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data } = await sb
      .from("settings")
      .select("value")
      .eq("key", "email_template")
      .maybeSingle();
    if (data?.value && typeof data.value === "object") {
      return data.value as EmailTemplate;
    }
    return DEFAULT_EMAIL_TEMPLATE;
  }
  return getMemoryStore().emailTemplate;
}

export async function updateEmailTemplate(
  template: EmailTemplate
): Promise<EmailTemplate> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    await sb.from("settings").upsert({
      key: "email_template",
      value: template,
      updated_at: new Date().toISOString(),
    });
    return template;
  }
  getMemoryStore().emailTemplate = template;
  return template;
}

// ============================================================================
// Inventory & History
// ============================================================================

export async function getInventoryHistory(): Promise<InventoryHistoryEntry[]> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const [histRes, resvHistRes] = await Promise.all([
      sb
        .from("inventory_history")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
      sb
        .from("settings")
        .select("value")
        .eq("key", "reserve_history")
        .maybeSingle(),
    ]);
    const mainRows = (histRes.data || []) as InventoryHistoryEntry[];
    const reserveRows = Array.isArray(resvHistRes.data?.value)
      ? (resvHistRes.data.value as InventoryHistoryEntry[])
      : [];
    return [...reserveRows, ...mainRows]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .slice(0, 200);
  }
  return getMemoryStore().inventoryHistory;
}

async function appendReserveHistory(entry: InventoryHistoryEntry): Promise<void> {
  if (!isSupabaseConfigured) {
    getMemoryStore().inventoryHistory.unshift(entry);
    return;
  }
  const sb = getSupabaseAdminClient()!;
  const { data } = await sb
    .from("settings")
    .select("value")
    .eq("key", "reserve_history")
    .maybeSingle();
  const existing = Array.isArray(data?.value)
    ? (data.value as InventoryHistoryEntry[])
    : [];
  const next = [entry, ...existing].slice(0, 200);
  await sb.from("settings").upsert({
    key: "reserve_history",
    value: next,
    updated_at: new Date().toISOString(),
  });
}

export async function addReserveStock(params: {
  productId: string;
  addQuantity: number;
  changedBy: string;
  reason?: string;
}): Promise<{ ok: boolean; error?: string; newReserve?: number }> {
  if (params.addQuantity <= 0 || !Number.isInteger(params.addQuantity)) {
    return { ok: false, error: "Quantity to add must be a positive whole number." };
  }

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const [prodRes, resvRes] = await Promise.all([
      sb.from("products").select("name").eq("id", params.productId).maybeSingle(),
      sb.from("settings").select("value").eq("key", "reserve_stock").maybeSingle(),
    ]);
    if (!prodRes.data) {
      return { ok: false, error: "Product not found." };
    }
    const reserveMap =
      resvRes.data?.value && typeof resvRes.data.value === "object"
        ? { ...(resvRes.data.value as Record<string, number>) }
        : {};
    const oldVal = Math.max(0, Number(reserveMap[params.productId] ?? 0));
    const newVal = oldVal + params.addQuantity;
    reserveMap[params.productId] = newVal;

    await sb.from("settings").upsert({
      key: "reserve_stock",
      value: reserveMap,
      updated_at: new Date().toISOString(),
    });

    await appendReserveHistory({
      id: crypto.randomUUID(),
      product_id: params.productId,
      product_name: prodRes.data.name,
      mess: "Reserve",
      changed_by: params.changedBy,
      old_value: oldVal,
      new_value: newVal,
      reason: params.reason
        ? `Added +${params.addQuantity} to Reserve — ${params.reason}`
        : `Added +${params.addQuantity} to Reserve`,
      created_at: new Date().toISOString(),
    });

    return { ok: true, newReserve: newVal };
  }

  const store = getMemoryStore();
  const product = store.products.find((p) => p.id === params.productId);
  if (!product) return { ok: false, error: "Product not found." };
  const oldVal = Math.max(0, Number(store.reserveStock[params.productId] ?? 0));
  const newVal = oldVal + params.addQuantity;
  store.reserveStock[params.productId] = newVal;

  await appendReserveHistory({
    id: crypto.randomUUID(),
    product_id: params.productId,
    product_name: product.name,
    mess: "Reserve",
    changed_by: params.changedBy,
    old_value: oldVal,
    new_value: newVal,
    reason: params.reason
      ? `Added +${params.addQuantity} to Reserve — ${params.reason}`
      : `Added +${params.addQuantity} to Reserve`,
    created_at: new Date().toISOString(),
  });

  return { ok: true, newReserve: newVal };
}

const ALL_LOCATIONS: StockLocation[] = ["Reserve", ...MESSES];

export async function transferStockBetweenLocations(params: {
  productId: string;
  source: StockLocation;
  allocations: Partial<Record<StockLocation, number>>;
  changedBy: string;
  reason?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!ALL_LOCATIONS.includes(params.source)) {
    return { ok: false, error: "Invalid source location." };
  }

  const targets: { location: StockLocation; qty: number }[] = [];
  for (const loc of ALL_LOCATIONS) {
    if (loc === params.source) continue;
    const qty = Number(params.allocations[loc] ?? 0);
    if (!Number.isInteger(qty) || qty < 0) {
      return {
        ok: false,
        error: "Transfer quantities must be non-negative whole numbers.",
      };
    }
    if (qty > 0) {
      targets.push({ location: loc, qty });
    }
  }

  const totalToTransfer = targets.reduce((s, t) => s + t.qty, 0);
  if (totalToTransfer <= 0) {
    return { ok: false, error: "Enter at least 1 unit to transfer." };
  }

  const summaryParts = targets
    .map((t) => `${t.location}: +${t.qty}`)
    .join(", ");
  const reasonNote = params.reason ? ` (${params.reason})` : "";
  const now = new Date().toISOString();

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const [prodRes, resvRes, invRes] = await Promise.all([
      sb.from("products").select("name").eq("id", params.productId).maybeSingle(),
      sb.from("settings").select("value").eq("key", "reserve_stock").maybeSingle(),
      sb.from("inventory").select("*").eq("product_id", params.productId),
    ]);

    if (!prodRes.data) {
      return { ok: false, error: "Product not found." };
    }

    const productName = prodRes.data.name;
    const reserveMap =
      resvRes.data?.value && typeof resvRes.data.value === "object"
        ? { ...(resvRes.data.value as Record<string, number>) }
        : {};
    const invRows = (invRes.data || []) as InventoryItem[];

    let oldSourceTotal = 0;
    let sourceAvailable = 0;

    if (params.source === "Reserve") {
      oldSourceTotal = Math.max(0, Number(reserveMap[params.productId] ?? 0));
      sourceAvailable = oldSourceTotal;
    } else {
      const srcInv = invRows.find((r) => r.mess === params.source);
      oldSourceTotal = srcInv?.total ?? 0;
      sourceAvailable = Math.max(0, oldSourceTotal - (srcInv?.reserved ?? 0));
    }

    if (totalToTransfer > sourceAvailable) {
      return {
        ok: false,
        error: `Cannot transfer ${totalToTransfer} units — only ${sourceAvailable} available in ${params.source}.`,
      };
    }

    const newSourceTotal = oldSourceTotal - totalToTransfer;
    let reserveDirty = false;

    // Deduct from source
    if (params.source === "Reserve") {
      reserveMap[params.productId] = newSourceTotal;
      reserveDirty = true;
      await appendReserveHistory({
        id: crypto.randomUUID(),
        product_id: params.productId,
        product_name: productName,
        mess: "Reserve",
        changed_by: params.changedBy,
        old_value: oldSourceTotal,
        new_value: newSourceTotal,
        reason: `Transferred to ${summaryParts}${reasonNote}`,
        created_at: now,
      });
    } else {
      await sb
        .from("inventory")
        .update({ total: newSourceTotal, updated_at: now })
        .eq("product_id", params.productId)
        .eq("mess", params.source);

      await sb.from("inventory_history").insert({
        product_id: params.productId,
        product_name: productName,
        mess: params.source,
        changed_by: params.changedBy,
        old_value: oldSourceTotal,
        new_value: newSourceTotal,
        reason: `Transferred to ${summaryParts}${reasonNote}`,
      });
    }

    // Add to targets
    for (const target of targets) {
      if (target.location === "Reserve") {
        const oldTarget = Math.max(0, Number(reserveMap[params.productId] ?? 0));
        const newTarget = oldTarget + target.qty;
        reserveMap[params.productId] = newTarget;
        reserveDirty = true;

        await appendReserveHistory({
          id: crypto.randomUUID(),
          product_id: params.productId,
          product_name: productName,
          mess: "Reserve",
          changed_by: params.changedBy,
          old_value: oldTarget,
          new_value: newTarget,
          reason: `Transferred +${target.qty} from ${params.source} (${oldSourceTotal} → ${newSourceTotal})${reasonNote}`,
          created_at: now,
        });
      } else {
        const existing = invRows.find((r) => r.mess === target.location);
        const oldTarget = existing?.total ?? 0;
        const newTarget = oldTarget + target.qty;
        if (existing) {
          await sb
            .from("inventory")
            .update({ total: newTarget, updated_at: now })
            .eq("product_id", params.productId)
            .eq("mess", target.location);
        } else {
          await sb.from("inventory").insert({
            product_id: params.productId,
            mess: target.location,
            total: newTarget,
            reserved: 0,
            updated_at: now,
          });
        }

        await sb.from("inventory_history").insert({
          product_id: params.productId,
          product_name: productName,
          mess: target.location,
          changed_by: params.changedBy,
          old_value: oldTarget,
          new_value: newTarget,
          reason: `Transferred +${target.qty} from ${params.source} (${oldSourceTotal} → ${newSourceTotal})${reasonNote}`,
        });
      }
    }

    if (reserveDirty) {
      await sb.from("settings").upsert({
        key: "reserve_stock",
        value: reserveMap,
        updated_at: now,
      });
    }

    return { ok: true };
  }

  // Demo mode
  const store = getMemoryStore();
  const product = store.products.find((p) => p.id === params.productId);
  if (!product) return { ok: false, error: "Product not found." };

  let oldSourceTotal = 0;
  let sourceAvailable = 0;
  if (params.source === "Reserve") {
    oldSourceTotal = Math.max(0, Number(store.reserveStock[params.productId] ?? 0));
    sourceAvailable = oldSourceTotal;
  } else {
    const srcInv = store.inventory.find(
      (i) => i.product_id === params.productId && i.mess === params.source
    );
    oldSourceTotal = srcInv?.total ?? 0;
    sourceAvailable = Math.max(0, oldSourceTotal - (srcInv?.reserved ?? 0));
  }

  if (totalToTransfer > sourceAvailable) {
    return {
      ok: false,
      error: `Cannot transfer ${totalToTransfer} units — only ${sourceAvailable} available in ${params.source}.`,
    };
  }

  const newSourceTotal = oldSourceTotal - totalToTransfer;
  if (params.source === "Reserve") {
    store.reserveStock[params.productId] = newSourceTotal;
  } else {
    const srcInv = store.inventory.find(
      (i) => i.product_id === params.productId && i.mess === params.source
    );
    if (srcInv) {
      srcInv.total = newSourceTotal;
      srcInv.updated_at = now;
    }
  }

  for (const target of targets) {
    if (target.location === "Reserve") {
      const oldTarget = Math.max(0, Number(store.reserveStock[params.productId] ?? 0));
      const newTarget = oldTarget + target.qty;
      store.reserveStock[params.productId] = newTarget;
      store.inventoryHistory.unshift({
        id: crypto.randomUUID(),
        product_id: params.productId,
        product_name: product.name,
        mess: "Reserve",
        changed_by: params.changedBy,
        old_value: oldTarget,
        new_value: newTarget,
        reason: `Transferred +${target.qty} from ${params.source} (${oldSourceTotal} → ${newSourceTotal})${reasonNote}`,
        created_at: now,
      });
    } else {
      const inv = store.inventory.find(
        (i) => i.product_id === params.productId && i.mess === target.location
      );
      if (!inv) continue;
      const oldTarget = inv.total;
      inv.total = oldTarget + target.qty;
      inv.updated_at = now;
      store.inventoryHistory.unshift({
        id: crypto.randomUUID(),
        product_id: params.productId,
        product_name: product.name,
        mess: target.location,
        changed_by: params.changedBy,
        old_value: oldTarget,
        new_value: inv.total,
        reason: `Transferred +${target.qty} from ${params.source} (${oldSourceTotal} → ${newSourceTotal})${reasonNote}`,
        created_at: now,
      });
    }
  }

  store.inventoryHistory.unshift({
    id: crypto.randomUUID(),
    product_id: params.productId,
    product_name: product.name,
    mess: params.source,
    changed_by: params.changedBy,
    old_value: oldSourceTotal,
    new_value: newSourceTotal,
    reason: `Transferred to ${summaryParts}${reasonNote}`,
    created_at: now,
  });

  return { ok: true };
}

export async function resetAllInventoryToZero(params: {
  changedBy: string;
}): Promise<{ ok: boolean; error?: string }> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { error: invErr } = await sb
      .from("inventory")
      .update({ total: 0, reserved: 0, updated_at: now })
      .neq("product_id", "");

    if (invErr) {
      return { ok: false, error: invErr.message };
    }

    await sb.from("settings").upsert({
      key: "reserve_stock",
      value: {},
      updated_at: now,
    });

    await appendReserveHistory({
      id: crypto.randomUUID(),
      product_id: "ALL",
      product_name: "All Products",
      mess: "Reserve",
      changed_by: params.changedBy,
      old_value: 0,
      new_value: 0,
      reason: "Reset all inventory (Reserve, A, C, D Mess) to 0",
      created_at: now,
    });

    return { ok: true };
  }

  const store = getMemoryStore();
  for (const inv of store.inventory) {
    inv.total = 0;
    inv.reserved = 0;
    inv.updated_at = now;
  }
  for (const p of store.products) {
    store.reserveStock[p.id] = 0;
  }
  store.inventoryHistory.unshift({
    id: crypto.randomUUID(),
    product_id: "ALL",
    product_name: "All Products",
    mess: "Reserve",
    changed_by: params.changedBy,
    old_value: 0,
    new_value: 0,
    reason: "Reset all inventory (Reserve, A, C, D Mess) to 0",
    created_at: now,
  });

  return { ok: true };
}

export async function transferReserveToMesses(params: {
  productId: string;
  allocations: Record<MessName, number>;
  changedBy: string;
  reason?: string;
}): Promise<{ ok: boolean; error?: string }> {
  return transferStockBetweenLocations({
    productId: params.productId,
    source: "Reserve",
    allocations: params.allocations,
    changedBy: params.changedBy,
    reason: params.reason,
  });
}

/**
 * Seeds the 6 sample SHG products and per-mess inventory rows into Supabase
 * (safe to run multiple times — existing rows are untouched).
 */
export async function seedSampleInventory(): Promise<{
  ok: boolean;
  error?: string;
  seeded: number;
}> {
  if (!isSupabaseConfigured) {
    const store = getMemoryStore();
    if (store.products.length === 0) {
      store.products = structuredClone(INITIAL_PRODUCTS);
      store.inventory = createSeedInventory();
    }
    return { ok: true, seeded: store.products.length };
  }

  const sb = getSupabaseAdminClient()!;
  const prodRows = INITIAL_PRODUCTS.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    category: p.category,
    price: p.price,
    artisan_group: p.artisan_group,
    low_stock_threshold: p.low_stock_threshold,
    active: p.active,
  }));

  const { error: prodError } = await sb
    .from("products")
    .upsert(prodRows, { onConflict: "id", ignoreDuplicates: true });

  if (prodError) {
    return {
      ok: false,
      seeded: 0,
      error: `Products table error: ${prodError.message}. Make sure you ran supabase/schema.sql in Supabase SQL Editor first.`,
    };
  }

  const invRows = createSeedInventory().map((i) => ({
    product_id: i.product_id,
    mess: i.mess,
    total: i.total,
    reserved: i.reserved,
  }));

  const { error: invError } = await sb
    .from("inventory")
    .upsert(invRows, { onConflict: "product_id,mess", ignoreDuplicates: true });

  if (invError) {
    return {
      ok: false,
      seeded: 0,
      error: `Inventory table error: ${invError.message}. Make sure you ran supabase/schema.sql in Supabase SQL Editor first.`,
    };
  }

  return { ok: true, seeded: prodRows.length };
}

export async function updateInventoryTotal(params: {
  productId: string;
  mess: MessName;
  newTotal: number;
  changedBy: string;
  reason?: string;
}): Promise<{ ok: boolean; error?: string; entry?: InventoryHistoryEntry }> {
  if (params.newTotal < 0 || !Number.isInteger(params.newTotal)) {
    return { ok: false, error: "Quantity must be a non-negative whole number." };
  }

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data: inv } = await sb
      .from("inventory")
      .select("*")
      .eq("product_id", params.productId)
      .eq("mess", params.mess)
      .maybeSingle();

    if (!inv) {
      return { ok: false, error: "Inventory record not found." };
    }
    if (params.newTotal < inv.reserved) {
      return {
        ok: false,
        error: `Cannot set total below currently reserved quantity (${inv.reserved}).`,
      };
    }

    const { data: product } = await sb
      .from("products")
      .select("name")
      .eq("id", params.productId)
      .maybeSingle();

    await sb
      .from("inventory")
      .update({ total: params.newTotal, updated_at: new Date().toISOString() })
      .eq("product_id", params.productId)
      .eq("mess", params.mess);

    const { data: histRow } = await sb
      .from("inventory_history")
      .insert({
        product_id: params.productId,
        product_name: product?.name || params.productId,
        mess: params.mess,
        changed_by: params.changedBy,
        old_value: inv.total,
        new_value: params.newTotal,
        reason: params.reason || "",
      })
      .select()
      .single();

    return { ok: true, entry: histRow as InventoryHistoryEntry };
  }

  const store = getMemoryStore();
  const inv = store.inventory.find(
    (i) => i.product_id === params.productId && i.mess === params.mess
  );
  if (!inv) return { ok: false, error: "Inventory record not found." };
  if (params.newTotal < inv.reserved) {
    return {
      ok: false,
      error: `Cannot set total below currently reserved quantity (${inv.reserved}).`,
    };
  }
  const product = store.products.find((p) => p.id === params.productId);
  const oldValue = inv.total;
  inv.total = params.newTotal;
  inv.updated_at = new Date().toISOString();

  const entry: InventoryHistoryEntry = {
    id: crypto.randomUUID(),
    product_id: params.productId,
    product_name: product?.name || params.productId,
    mess: params.mess,
    changed_by: params.changedBy,
    old_value: oldValue,
    new_value: params.newTotal,
    reason: params.reason || "",
    created_at: new Date().toISOString(),
  };
  store.inventoryHistory.unshift(entry);
  return { ok: true, entry };
}

// ============================================================================
// Orders & OTP Lifecycle
// ============================================================================

export async function expirePendingOtps(): Promise<number> {
  const nowIso = new Date().toISOString();
  let expiredCount = 0;

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data: expiredOrders } = await sb
      .from("orders")
      .select("*")
      .eq("status", "Pending OTP")
      .lt("otp_expires_at", nowIso);

    for (const order of (expiredOrders || []) as Order[]) {
      await cancelOrder(order.id);
      expiredCount++;
    }
    return expiredCount;
  }

  const store = getMemoryStore();
  for (const order of store.orders) {
    if (order.status === "Pending OTP" && order.otp_expires_at < nowIso) {
      await cancelOrder(order.id);
      expiredCount++;
    }
  }
  return expiredCount;
}

export async function createOrder(input: {
  buyer_name: string;
  buyer_email: string;
  buyer_id: string;
  buyer_phone: string;
  mess: MessName;
  is_self_gift: boolean;
  recipient_name: string;
  recipient_id: string;
  recipient_email: string;
  recipient_hostel: string;
  recipient_phone: string;
  items: { product_id: string; quantity: number }[];
}): Promise<{ ok: boolean; error?: string; order?: Order }> {
  await expirePendingOtps();

  const salesOpen = await getSalesOpen();
  if (!salesOpen) {
    return { ok: false, error: "Sales are currently closed by the admin." };
  }

  const cleanItems = input.items.filter((i) => i.quantity > 0);
  if (cleanItems.length === 0) {
    return { ok: false, error: "Please select at least one product." };
  }

  const catalog = await getCatalog();
  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  for (const req of cleanItems) {
    const prod = catalog.products.find((p) => p.id === req.product_id);
    if (!prod) {
      return { ok: false, error: `Unknown product: ${req.product_id}` };
    }
    const available =
      (prod.reserve ?? 0) +
      MESSES.reduce((sum, m) => sum + prod.stock[m].available, 0);
    if (req.quantity > available) {
      return {
        ok: false,
        error: `Only ${available} unit(s) of "${prod.name}" available across all stalls & reserve.`,
      };
    }
    orderItems.push({
      product_id: prod.id,
      name: prod.name,
      price: prod.price,
      quantity: req.quantity,
    });
    subtotal += prod.price * req.quantity;
  }

  const otpCode = generateOtp();
  const otpExpiresAt = new Date(
    Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
  ).toISOString();
  const now = new Date().toISOString();
  const orderCode = generateOrderCode();

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    // Do NOT reserve/deduct stock before OTP is verified.
    // Stock is only reserved/deducted inside verifyOrderOtp() once the order is placed.
    const { data, error } = await sb
      .from("orders")
      .insert({
        order_code: orderCode,
        buyer_name: input.buyer_name,
        buyer_email: input.buyer_email,
        buyer_id: input.buyer_id,
        buyer_phone: input.buyer_phone,
        mess: input.mess,
        is_self_gift: input.is_self_gift,
        recipient_name: input.recipient_name,
        recipient_id: input.recipient_id,
        recipient_email: input.recipient_email,
        recipient_hostel: input.recipient_hostel,
        recipient_phone: input.recipient_phone,
        items: orderItems,
        subtotal,
        status: "Pending OTP",
        otp_code: otpCode,
        otp_expires_at: otpExpiresAt,
      })
      .select()
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Failed to create order." };
    }
    return { ok: true, order: data as Order };
  }

  // Demo mode: do NOT deduct stock before OTP verification
  const store = getMemoryStore();

  const order: Order = {
    id: crypto.randomUUID(),
    order_code: orderCode,
    buyer_name: input.buyer_name,
    buyer_email: input.buyer_email,
    buyer_id: input.buyer_id,
    buyer_phone: input.buyer_phone,
    mess: input.mess,
    is_self_gift: input.is_self_gift,
    recipient_name: input.recipient_name,
    recipient_id: input.recipient_id,
    recipient_email: input.recipient_email,
    recipient_hostel: input.recipient_hostel,
    recipient_phone: input.recipient_phone,
    items: orderItems,
    subtotal,
    status: "Pending OTP",
    otp_code: otpCode,
    otp_expires_at: otpExpiresAt,
    created_at: now,
  };
  store.orders.unshift(order);
  return { ok: true, order };
}

export async function getOrderById(id: string): Promise<Order | null> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data } = await sb
      .from("orders")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return (data as Order) || null;
  }
  return getMemoryStore().orders.find((o) => o.id === id) || null;
}

export async function getAllOrders(): Promise<Order[]> {
  await expirePendingOtps();
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data } = await sb
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    return (data || []) as Order[];
  }
  return getMemoryStore().orders;
}

export async function verifyOrderOtp(
  orderId: string,
  otpInput: string
): Promise<{ ok: boolean; error?: string; order?: Order }> {
  const order = await getOrderById(orderId);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "Pending OTP") {
    return { ok: false, error: `Order is already ${order.status}.` };
  }
  if (new Date(order.otp_expires_at).getTime() < Date.now()) {
    await cancelOrder(order.id);
    return {
      ok: false,
      error: "OTP has expired (10-minute limit). Held stock has been released.",
    };
  }
  if (order.otp_code !== otpInput.trim()) {
    return { ok: false, error: "Incorrect OTP. Please ask the stall admin." };
  }

  const now = new Date().toISOString();
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;

    // Load current reserve map once for shortfall pulls
    const { data: resvData } = await sb
      .from("settings")
      .select("value")
      .eq("key", "reserve_stock")
      .maybeSingle();
    const reserveMap: Record<string, number> =
      resvData?.value && typeof resvData.value === "object"
        ? { ...(resvData.value as Record<string, number>) }
        : {};

    // Re-check global available stock (Reserve + A + C + D) across all items first
    for (const item of order.items) {
      const { data: invRows } = await sb
        .from("inventory")
        .select("*")
        .eq("product_id", item.product_id);
      const rows = (invRows || []) as InventoryItem[];
      const messAvail = rows.reduce(
        (sum, r) => sum + Math.max(0, r.total - r.reserved),
        0
      );
      const reserveAvail = Math.max(0, Number(reserveMap[item.product_id] ?? 0));
      const totalAvailable = messAvail + reserveAvail;
      if (item.quantity > totalAvailable) {
        return {
          ok: false,
          error: `Only ${totalAvailable} unit(s) of "${item.name}" are still available across all stalls & reserve.`,
        };
      }
    }

    // Reserve/deduct stock NOW that OTP is verified and order is placed.
    // If order.mess doesn't have enough, auto-pull the shortfall from Reserve then other messes
    // so Postgres constraint `reserved <= total` always holds.
    let reserveDirty = false;
    for (const item of order.items) {
      const { data: invRows } = await sb
        .from("inventory")
        .select("*")
        .eq("product_id", item.product_id);
      const rows = (invRows || []) as InventoryItem[];
      const target = rows.find((r) => r.mess === order.mess);
      const targetTotal = target?.total ?? 0;
      const targetReserved = target?.reserved ?? 0;
      const targetAvail = Math.max(0, targetTotal - targetReserved);
      let shortfall = Math.max(0, item.quantity - targetAvail);
      let newTargetTotal = targetTotal;

      // 1. Pull shortfall from Reserve first
      if (shortfall > 0) {
        const resvAvail = Math.max(0, Number(reserveMap[item.product_id] ?? 0));
        const take = Math.min(shortfall, resvAvail);
        if (take > 0) {
          reserveMap[item.product_id] = resvAvail - take;
          reserveDirty = true;
          newTargetTotal += take;
          shortfall -= take;
        }
      }

      // 2. Pull any remaining shortfall from other messes
      if (shortfall > 0) {
        for (const otherMess of MESSES) {
          if (otherMess === order.mess || shortfall <= 0) continue;
          const other = rows.find((r) => r.mess === otherMess);
          if (!other) continue;
          const otherAvail = Math.max(0, other.total - other.reserved);
          const take = Math.min(shortfall, otherAvail);
          if (take > 0) {
            await sb
              .from("inventory")
              .update({ total: other.total - take, updated_at: now })
              .eq("product_id", item.product_id)
              .eq("mess", otherMess);
            newTargetTotal += take;
            shortfall -= take;
          }
        }
      }

      if (target) {
        await sb
          .from("inventory")
          .update({
            total: newTargetTotal,
            reserved: targetReserved + item.quantity,
            updated_at: now,
          })
          .eq("product_id", item.product_id)
          .eq("mess", order.mess);
      } else {
        await sb.from("inventory").insert({
          product_id: item.product_id,
          mess: order.mess,
          total: newTargetTotal,
          reserved: item.quantity,
          updated_at: now,
        });
      }
    }

    if (reserveDirty) {
      await sb.from("settings").upsert({
        key: "reserve_stock",
        value: reserveMap,
        updated_at: now,
      });
    }

    const { data, error } = await sb
      .from("orders")
      .update({ status: "Placed", otp_verified_at: now })
      .eq("id", orderId)
      .select()
      .single();
    if (error || !data) {
      return { ok: false, error: error?.message || "Failed to confirm order." };
    }
    return { ok: true, order: data as Order };
  }

  // Demo mode: check global available (Reserve + A + C + D) and auto-pull shortfall on OTP confirm
  const store = getMemoryStore();
  for (const item of order.items) {
    const messAvail = MESSES.reduce((sum, m) => {
      const inv = store.inventory.find(
        (i) => i.product_id === item.product_id && i.mess === m
      );
      return sum + Math.max(0, (inv?.total ?? 0) - (inv?.reserved ?? 0));
    }, 0);
    const reserveAvail = Math.max(0, Number(store.reserveStock[item.product_id] ?? 0));
    const totalAvailable = messAvail + reserveAvail;
    if (item.quantity > totalAvailable) {
      return {
        ok: false,
        error: `Only ${totalAvailable} unit(s) of "${item.name}" are still available across all stalls & reserve.`,
      };
    }
  }
  for (const item of order.items) {
    const target = store.inventory.find(
      (i) => i.product_id === item.product_id && i.mess === order.mess
    );
    if (!target) continue;
    const targetAvail = Math.max(0, target.total - target.reserved);
    let shortfall = Math.max(0, item.quantity - targetAvail);

    if (shortfall > 0) {
      const resvAvail = Math.max(0, Number(store.reserveStock[item.product_id] ?? 0));
      const take = Math.min(shortfall, resvAvail);
      if (take > 0) {
        store.reserveStock[item.product_id] = resvAvail - take;
        target.total += take;
        shortfall -= take;
      }
    }

    if (shortfall > 0) {
      for (const otherMess of MESSES) {
        if (otherMess === order.mess || shortfall <= 0) continue;
        const other = store.inventory.find(
          (i) => i.product_id === item.product_id && i.mess === otherMess
        );
        if (!other) continue;
        const otherAvail = Math.max(0, other.total - other.reserved);
        const take = Math.min(shortfall, otherAvail);
        if (take > 0) {
          other.total -= take;
          other.updated_at = now;
          target.total += take;
          shortfall -= take;
        }
      }
    }

    target.reserved += item.quantity;
    target.updated_at = now;
  }

  order.status = "Placed";
  order.otp_verified_at = now;
  return { ok: true, order };
}

export async function markOrderDelivered(
  orderId: string,
  delivered: boolean
): Promise<{ ok: boolean; error?: string; order?: Order }> {
  const order = await getOrderById(orderId);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status === "Pending OTP" || order.status === "Cancelled") {
    return {
      ok: false,
      error: `Cannot toggle delivery for an order with status "${order.status}".`,
    };
  }

  const newStatus: OrderStatus = delivered ? "Delivered" : "Placed";
  if (order.status === newStatus) {
    return { ok: true, order };
  }

  const now = new Date().toISOString();

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;

    // Block delivery if any item is out of stock at the assigned mess
    if (delivered) {
      for (const item of order.items) {
        const { data: inv } = await sb
          .from("inventory")
          .select("total, reserved")
          .eq("product_id", item.product_id)
          .eq("mess", order.mess)
          .maybeSingle();
        const stockTotal = inv?.total ?? 0;
        if (stockTotal < item.quantity) {
          return {
            ok: false,
            error: `Warning: Delivery won't happen because "${item.name}" is out of stock at ${order.mess} (${stockTotal} available, ${item.quantity} needed). Please transfer stock from another mess or Reserve first.`,
          };
        }
      }
    }

    for (const item of order.items) {
      const { data: inv } = await sb
        .from("inventory")
        .select("total, reserved")
        .eq("product_id", item.product_id)
        .eq("mess", order.mess)
        .single();
      if (!inv) continue;

      if (delivered) {
        // Finalize deduction: remove from both total and reserved
        await sb
          .from("inventory")
          .update({
            total: Math.max(0, inv.total - item.quantity),
            reserved: Math.max(0, inv.reserved - item.quantity),
            updated_at: now,
          })
          .eq("product_id", item.product_id)
          .eq("mess", order.mess);
      } else {
        // Revert to Placed: restore total & reserved
        await sb
          .from("inventory")
          .update({
            total: inv.total + item.quantity,
            reserved: inv.reserved + item.quantity,
            updated_at: now,
          })
          .eq("product_id", item.product_id)
          .eq("mess", order.mess);
      }
    }

    const { data, error } = await sb
      .from("orders")
      .update({
        status: newStatus,
        delivered_at: delivered ? now : null,
      })
      .eq("id", orderId)
      .select()
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Failed to update order." };
    }
    return { ok: true, order: data as Order };
  }

  const store = getMemoryStore();
  // Block delivery if any item is out of stock at the assigned mess
  if (delivered) {
    for (const item of order.items) {
      const inv = store.inventory.find(
        (i) => i.product_id === item.product_id && i.mess === order.mess
      );
      const stockTotal = inv?.total ?? 0;
      if (stockTotal < item.quantity) {
        return {
          ok: false,
          error: `Warning: Delivery won't happen because "${item.name}" is out of stock at ${order.mess} (${stockTotal} available, ${item.quantity} needed). Please transfer stock from another mess or Reserve first.`,
        };
      }
    }
  }

  for (const item of order.items) {
    const inv = store.inventory.find(
      (i) => i.product_id === item.product_id && i.mess === order.mess
    );
    if (!inv) continue;
    if (delivered) {
      inv.total = Math.max(0, inv.total - item.quantity);
      inv.reserved = Math.max(0, inv.reserved - item.quantity);
    } else {
      inv.total += item.quantity;
      inv.reserved += item.quantity;
    }
    inv.updated_at = now;
  }

  order.status = newStatus;
  order.delivered_at = delivered ? now : null;
  return { ok: true, order };
}

export async function cancelOrder(
  orderId: string
): Promise<{ ok: boolean; error?: string; order?: Order }> {
  const order = await getOrderById(orderId);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status === "Cancelled") return { ok: true, order };
  if (order.status === "Delivered") {
    return { ok: false, error: "Delivered orders cannot be cancelled." };
  }

  const now = new Date().toISOString();
  // Only release reserved stock if the order had already passed OTP verification (status === "Placed").
  // Pending OTP orders have not deducted stock yet.
  const hadReservedStock = order.status === "Placed";

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    if (hadReservedStock) {
      for (const item of order.items) {
        const { data: inv } = await sb
          .from("inventory")
          .select("reserved")
          .eq("product_id", item.product_id)
          .eq("mess", order.mess)
          .single();
        if (inv) {
          await sb
            .from("inventory")
            .update({
              reserved: Math.max(0, inv.reserved - item.quantity),
              updated_at: now,
            })
            .eq("product_id", item.product_id)
            .eq("mess", order.mess);
        }
      }
    }

    const { data, error } = await sb
      .from("orders")
      .update({ status: "Cancelled", cancelled_at: now })
      .eq("id", orderId)
      .select()
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Failed to cancel order." };
    }
    return { ok: true, order: data as Order };
  }

  const store = getMemoryStore();
  if (hadReservedStock) {
    for (const item of order.items) {
      const inv = store.inventory.find(
        (i) => i.product_id === item.product_id && i.mess === order.mess
      );
      if (inv) {
        inv.reserved = Math.max(0, inv.reserved - item.quantity);
        inv.updated_at = now;
      }
    }
  }

  order.status = "Cancelled";
  order.cancelled_at = now;
  return { ok: true, order };
}

export async function deleteOrder(
  orderId: string
): Promise<{ ok: boolean; error?: string }> {
  const order = await getOrderById(orderId);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "Cancelled") {
    return { ok: false, error: "Only cancelled orders can be removed." };
  }

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { error } = await sb.from("orders").delete().eq("id", orderId);
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }

  const store = getMemoryStore();
  store.orders = store.orders.filter((o) => o.id !== orderId);
  return { ok: true };
}

// ============================================================================
// Email Logs
// ============================================================================

export async function logEmail(entry: Omit<EmailLog, "id" | "sent_at">): Promise<EmailLog> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data } = await sb
      .from("email_logs")
      .insert({ ...entry, sent_at: now })
      .select()
      .single();
    return data as EmailLog;
  }

  const log: EmailLog = {
    id: crypto.randomUUID(),
    ...entry,
    sent_at: now,
  };
  getMemoryStore().emailLogs.unshift(log);
  return log;
}

export async function getEmailLogs(): Promise<EmailLog[]> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data } = await sb
      .from("email_logs")
      .select("*")
      .order("sent_at", { ascending: false })
      .limit(200);
    return (data || []) as EmailLog[];
  }
  return getMemoryStore().emailLogs;
}

export async function getEmailLogById(id: string): Promise<EmailLog | null> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data } = await sb
      .from("email_logs")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return (data as EmailLog) || null;
  }
  return getMemoryStore().emailLogs.find((e) => e.id === id) || null;
}

/**
 * Checks whether a buyer order confirmation email has already been sent
 * for the given order ID (prevents duplicate sends on retries).
 */
export async function hasOrderConfirmationEmailSent(
  orderId: string
): Promise<boolean> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    const { data } = await sb
      .from("email_logs")
      .select("id")
      .eq("order_id", orderId)
      .eq("status", "sent")
      .limit(1);
    return Boolean(data && data.length > 0);
  }
  return getMemoryStore().emailLogs.some(
    (e) => e.order_id === orderId && e.status === "sent"
  );
}

/**
 * Returns confirmed (`Placed`), non-self-gift orders whose end-of-day
 * notification email has NOT been sent in a batch packet yet.
 */
export async function getPendingEmailOrders(): Promise<Order[]> {
  const all = await getAllOrders();
  return all.filter(
    (o) => o.status === "Placed" && !o.is_self_gift && !o.email_sent_at
  );
}

/**
 * Marks a list of orders as included in a sent email batch packet so that
 * any new orders arriving afterward go into the next packet.
 */
export async function markOrdersEmailBatchSent(
  orderIds: string[],
  batchId: string
): Promise<void> {
  if (orderIds.length === 0) return;
  const now = new Date().toISOString();

  if (isSupabaseConfigured) {
    const sb = getSupabaseAdminClient()!;
    await sb
      .from("orders")
      .update({ email_sent_at: now, email_batch_id: batchId })
      .in("id", orderIds);
    return;
  }

  const store = getMemoryStore();
  const idSet = new Set(orderIds);
  for (const order of store.orders) {
    if (idSet.has(order.id)) {
      order.email_sent_at = now;
      order.email_batch_id = batchId;
    }
  }
}
