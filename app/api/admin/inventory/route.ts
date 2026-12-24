import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  addReserveStock,
  getCatalog,
  getInventoryHistory,
  resetAllInventoryToZero,
  seedSampleInventory,
  transferStockBetweenLocations,
} from "@/lib/store";
import { StockLocation } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [catalog, history] = await Promise.all([
    getCatalog(),
    getInventoryHistory(),
  ]);

  return NextResponse.json({ ...catalog, history });
}

export async function POST() {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await seedSampleInventory();
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, seeded: result.seeded });
}

export async function PATCH(req: NextRequest) {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action, productId, reason } = body;

    if (action === "reset_all_zero") {
      const result = await resetAllInventoryToZero({
        changedBy: session.username,
      });
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (!productId) {
      return NextResponse.json({ error: "Missing productId." }, { status: 400 });
    }

    if (action === "add_reserve") {
      const result = await addReserveStock({
        productId,
        addQuantity: Number(body.addQuantity),
        changedBy: session.username,
        reason: String(reason || "").trim(),
      });
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json({ ok: true, newReserve: result.newReserve });
    }

    if (action === "transfer" || action === "transfer_reserve") {
      const source: StockLocation =
        action === "transfer_reserve"
          ? "Reserve"
          : (body.source as StockLocation);
      const allocations =
        action === "transfer_reserve"
          ? {
              "A Mess": Number(body.toA || 0),
              "C Mess": Number(body.toC || 0),
              "D Mess": Number(body.toD || 0),
            }
          : (body.allocations as Partial<Record<StockLocation, number>>) || {};

      const result = await transferStockBetweenLocations({
        productId,
        source,
        allocations,
        changedBy: session.username,
        reason: String(reason || "").trim(),
      });
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { error: "Unsupported inventory action. Use Reserve to add or transfer stock." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
