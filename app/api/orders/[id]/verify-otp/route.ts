import { NextRequest, NextResponse } from "next/server";
import { verifyOrderOtp } from "@/lib/store";
import { renderOrderConfirmationEmail, sendGiftEmail } from "@/lib/email";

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

  // Send buyer order confirmation email via Gmail SMTP (idempotent & non-blocking).
  // Any email failure is logged safely without losing or rolling back the order.
  // Note: Anonymous recipient emails remain queued for the end-of-day BCC batch on /admin/email.
  let emailStatus: "sent" | "failed" | "queued" | "skipped" = order.is_self_gift
    ? "skipped"
    : "queued";

  try {
    if (order.buyer_email) {
      const { subject, body: emailBody } = renderOrderConfirmationEmail(order);
      const sendRes = await sendGiftEmail({
        to: order.buyer_email,
        subject,
        body: emailBody,
      });

      if (sendRes.ok && !sendRes.simulated) {
        emailStatus = "sent";
      } else if (!sendRes.ok) {
        emailStatus = "failed";
      }
    }
  } catch (err) {
    console.error(
      "[Order Confirmation Email Error] Order preserved:",
      err instanceof Error ? err.message : "Unknown error"
    );
    emailStatus = "failed";
  }

  const { otp_code: _omit, ...safeOrder } = order;
  void _omit;

  return NextResponse.json({ order: safeOrder, emailStatus });
}
