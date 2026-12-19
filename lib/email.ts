import { Resend } from "resend";
import { EmailTemplate, Order } from "./types";

const resendApiKey = process.env.RESEND_API_KEY || "";
const emailFrom =
  process.env.EMAIL_FROM || "Crafts of Joy <onboarding@resend.dev>";

export const isResendConfigured = Boolean(resendApiKey);

export function renderEmailTemplate(
  template: EmailTemplate,
  order: Order
): { subject: string; body: string } {
  const itemsSummary = order.items
    .map((item) => `${item.name} × ${item.quantity}`)
    .join(", ");

  const replacePlaceholders = (text: string) =>
    text
      .replaceAll("[Stall name]", order.mess)
      .replaceAll("[Order code]", order.order_code)
      .replaceAll("[Items]", itemsSummary)
      .replaceAll("[Recipient name]", order.recipient_name)
      .replaceAll("[Recipient hostel]", order.recipient_hostel);

  return {
    subject: replacePlaceholders(template.subject),
    body: replacePlaceholders(template.body),
  };
}

export function renderBatchEmailTemplate(
  template: EmailTemplate,
  stallLabel: string
): { subject: string; body: string } {
  const replacePlaceholders = (text: string) =>
    text
      .replaceAll("[Stall name]", stallLabel)
      .replaceAll("[Order code]", "See your stall admin")
      .replaceAll("[Items]", "Handmade Craft of Joy gift")
      .replaceAll("[Recipient name]", "Friend")
      .replaceAll("[Recipient hostel]", "your hostel");

  return {
    subject: replacePlaceholders(template.subject),
    body: replacePlaceholders(template.body),
  };
}

function buildEmailHtml(body: string): string {
  return `
    <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; padding: 32px; background: #fbf7f0; border: 1px solid #e7ddd1; border-radius: 12px; color: #2c1e16;">
      <h2 style="color: #c04520; margin-top: 0;">Crafts of Joy</h2>
      <div style="font-family: system-ui, sans-serif; line-height: 1.6; white-space: pre-line;">${body}</div>
      <hr style="border: none; border-top: 1px solid #e7ddd1; margin: 24px 0;" />
      <p style="font-family: system-ui, sans-serif; font-size: 12px; color: #7a5b47; margin: 0;">
        Handmade by SHG Women · BITS Pilani K.K. Birla Goa Campus
      </p>
    </div>
  `;
}

export async function sendGiftEmail(params: {
  to: string;
  subject: string;
  body: string;
}): Promise<{ ok: boolean; error?: string; simulated?: boolean }> {
  if (!isResendConfigured) {
    // Graceful demo fallback when RESEND_API_KEY is not configured
    console.log("[Email Demo Mode] Would send email:", params);
    return { ok: true, simulated: true };
  }

  try {
    const resend = new Resend(resendApiKey);
    const { error } = await resend.emails.send({
      from: emailFrom,
      to: params.to,
      subject: params.subject,
      text: params.body,
      html: buildEmailHtml(params.body),
    });

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to send email",
    };
  }
}

/**
 * Sends a single anonymous batch email with all recipients in BCC.
 * The `to` address is set to the sender address so recipients cannot see each other.
 */
export async function sendBatchBccEmail(params: {
  bcc: string[];
  subject: string;
  body: string;
}): Promise<{ ok: boolean; error?: string; simulated?: boolean }> {
  const uniqueBcc = Array.from(
    new Set(params.bcc.map((e) => e.trim().toLowerCase()).filter(Boolean))
  );

  if (uniqueBcc.length === 0) {
    return { ok: false, error: "No recipient emails in this batch." };
  }

  if (!isResendConfigured) {
    console.log("[Email Demo Mode] Would send BCC batch:", {
      count: uniqueBcc.length,
      bcc: uniqueBcc,
      subject: params.subject,
    });
    return { ok: true, simulated: true };
  }

  // Extract plain address from `Name <email@domain>` for the `to` field
  const emailMatch = emailFrom.match(/<([^>]+)>/);
  const toAddress = emailMatch ? emailMatch[1] : emailFrom;

  try {
    const resend = new Resend(resendApiKey);
    const { error } = await resend.emails.send({
      from: emailFrom,
      to: toAddress,
      bcc: uniqueBcc,
      subject: params.subject,
      text: params.body,
      html: buildEmailHtml(params.body),
    });

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to send batch email",
    };
  }
}
