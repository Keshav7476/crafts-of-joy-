import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getCatalog,
  getInventoryHistory,
  seedSampleInventory,
  updateInventoryTotal,
} from "@/lib/store";
import { MESSES } from "@/lib/constants";
import { MessName } from "@/lib/types";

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
    const { productId, mess, newTotal, reason } = await req.json();
    if (!productId || !MESSES.includes(mess as MessName)) {
      return NextResponse.json({ error: "Invalid product or mess." }, { status: 400 });
    }

    const parsedTotal = Number(newTotal);
    const result = await updateInventoryTotal({
      productId,
      mess: mess as MessName,
      newTotal: parsedTotal,
      changedBy: session.username,
      reason: String(reason || "").trim(),
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true, entry: result.entry });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
