import { NextRequest, NextResponse } from "next/server";
import { verifyOrderOtp } from "@/lib/store";
import { syncOrderToGoogleSheet } from "@/lib/sheets";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();
  const otp = String(body.otp || "").trim();

  if (!otp) {
    return NextResponse.json({ error: "Please enter the OTP." }, { status: 400 });
  }

  const result = await verifyOrderOtp(id, otp);
  if (!result.ok || !result.order) {
    return NextResponse.json(
      { error: result.error || "OTP verification failed." },
      { status: 400 }
    );
  }

  const order = result.order;

  // Emails are queued for the end-of-day BCC batch packet sent from /admin/email.
  // Self-gift orders collect on the spot at the stall, so no email is needed.
  const emailStatus: "queued" | "skipped" = order.is_self_gift
    ? "skipped"
    : "queued";

  // Sync confirmed order to Google Sheet (non-blocking)
  await syncOrderToGoogleSheet(order);

  const { otp_code: _omit, ...safeOrder } = order;
  void _omit;

  return NextResponse.json({ order: safeOrder, emailStatus });
}
