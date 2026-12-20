import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { cancelOrder, getAllOrders, markOrderDelivered } from "@/lib/store";
import {
  GOOGLE_SHEET_URL,
  isSheetsConfigured,
  syncOrderToGoogleSheet,
} from "@/lib/sheets";
import { createExcelFeedToken } from "./feed/route";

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
      await syncOrderToGoogleSheet(res.order);
      return NextResponse.json({ order: res.order });
    }

    const res = await markOrderDelivered(orderId, Boolean(delivered));
    if (!res.ok || !res.order) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    await syncOrderToGoogleSheet(res.order);
    return NextResponse.json({ order: res.order });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
