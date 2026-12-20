import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAllOrders } from "@/lib/store";
import { formatDateTime } from "@/lib/constants";

export const dynamic = "force-dynamic";

function getFeedSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.CRON_SECRET ||
    "coj-demo-session-secret-change-in-production"
  );
}

export function createExcelFeedToken(): string {
  return crypto
    .createHmac("sha256", getFeedSecret())
    .update("coj-excel-live-feed-v1")
    .digest("hex")
    .slice(0, 32);
}

function csvCell(val: string | number): string {
  const str = String(val ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  const expected = createExcelFeedToken();
  const validToken =
    token.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));

  if (!validToken) {
    const session = await isAdminAuthenticated();
    if (!session.authenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const sheet = req.nextUrl.searchParams.get("sheet") === "buyer" ? "buyer" : "all";
  const orders = await getAllOrders();

  const lines: string[] = [];

  if (sheet === "buyer") {
    lines.push(
      [
        "Order Code",
        "Date & Time",
        "Buyer Name",
        "Student ID",
        "Email ID",
        "Phone",
        "Product Details",
        "Amount (INR)",
        "Delivery Status",
      ]
        .map(csvCell)
        .join(",")
    );

    for (const order of orders) {
      const itemsText = order.items
        .map((i) => `${i.name} x${i.quantity}`)
        .join("; ");
      const status =
        order.status === "Delivered"
          ? "Delivered"
          : order.status === "Cancelled"
          ? "Cancelled"
          : "Undelivered";
      lines.push(
        [
          order.order_code,
          formatDateTime(order.created_at),
          order.buyer_name,
          order.buyer_id,
          order.buyer_email,
          order.buyer_phone,
          itemsText,
          order.subtotal,
          status,
        ]
          .map(csvCell)
          .join(",")
      );
    }
  } else {
    lines.push(
      [
        "Order Code",
        "Date & Time",
        "Assigned Mess",
        "Buyer Name",
        "Buyer ID",
        "Buyer Email",
        "Buyer Phone",
        "Recipient Name",
        "Recipient ID",
        "Recipient Email",
        "Recipient Hostel",
        "Recipient Phone",
        "Product Details",
        "Amount (INR)",
        "Delivery Status",
      ]
        .map(csvCell)
        .join(",")
    );

    for (const order of orders) {
      const itemsText = order.items
        .map((i) => `${i.name} x${i.quantity}`)
        .join("; ");
      const status =
        order.status === "Delivered"
          ? "Delivered"
          : order.status === "Cancelled"
          ? "Cancelled"
          : "Undelivered";
      lines.push(
        [
          order.order_code,
          formatDateTime(order.created_at),
          order.mess,
          order.buyer_name,
          order.buyer_id,
          order.buyer_email,
          order.buyer_phone,
          order.is_self_gift ? "Self (At Stall)" : order.recipient_name,
          order.is_self_gift ? order.buyer_id : order.recipient_id,
          order.is_self_gift ? order.buyer_email : order.recipient_email,
          order.is_self_gift ? order.mess : order.recipient_hostel,
          order.is_self_gift ? order.buyer_phone : order.recipient_phone,
          itemsText,
          order.subtotal,
          status,
        ]
          .map(csvCell)
          .join(",")
      );
    }
  }

  return new NextResponse(lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
