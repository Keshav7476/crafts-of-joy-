import { NextRequest, NextResponse } from "next/server";
import { getOrderById } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  // Strip OTP before returning to buyer-facing UI
  const { otp_code: _omit, ...safeOrder } = order;
  void _omit;

  return NextResponse.json({ order: safeOrder });
}
