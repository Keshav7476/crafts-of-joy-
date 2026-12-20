import { NextRequest, NextResponse } from "next/server";
import { createExcelFeedToken, isAdminAuthenticated } from "@/lib/auth";
import { cancelOrder, getAllOrders, markOrderDelivered } from "@/lib/store";
import {
  GOOGLE_SHEET_URL,
  isSheetsConfigured,
  syncAllOrdersToGoogleSheet,
  syncOrderToGoogleSheet,
} from "@/lib/sheets";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await getAllOrders();
  return NextResponse.json({
    orders,
    sheetsConfigured: isSheetsConfigured,
    sheetUrl: GOOGLE_SHEET_URL,
    excelFeedToken: createExcelFeedToken(),
  });
}

export async function PATCH(req: NextRequest) {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { orderId, action, delivered } = await req.json();
    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId." }, { status: 400 });
    }

    if (action === "cancel") {
      const res = await cancelOrder(orderId);
      if (!res.ok || !res.order) {
        return NextResponse.json({ error: res.error }, { status: 400 });
      }
      const sheetSync = await syncOrderToGoogleSheet(res.order);
      return NextResponse.json({ order: res.order, sheetSync });
    }

    const res = await markOrderDelivered(orderId, Boolean(delivered));
    if (!res.ok || !res.order) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    const sheetSync = await syncOrderToGoogleSheet(res.order);
    return NextResponse.json({ order: res.order, sheetSync });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}

export async function POST() {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await getAllOrders();
  const result = await syncAllOrdersToGoogleSheet(orders);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error || "Failed to sync to Google Sheet." },
      { status: 400 }
    );
  }
  return NextResponse.json(result);
}
