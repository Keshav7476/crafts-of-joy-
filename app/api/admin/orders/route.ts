import { NextRequest, NextResponse } from "next/server";
import { createExcelFeedToken, isAdminAuthenticated } from "@/lib/auth";
import { cancelOrder, getAllOrders, markOrderDelivered } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await getAllOrders();
  return NextResponse.json({
    orders,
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
      return NextResponse.json({ order: res.order });
    }

    const res = await markOrderDelivered(orderId, Boolean(delivered));
    if (!res.ok || !res.order) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ order: res.order });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
