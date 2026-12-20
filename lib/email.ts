import nodemailer, { Transporter } from "nodemailer";
import { formatINR, getMessFromHostel } from "./constants";
import { EmailTemplate, Order } from "./types";

const gmailUser = (process.env.GMAIL_USER || "").trim();
const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");

export const isEmailConfigured = Boolean(gmailUser && gmailAppPassword);

function getSenderAddress(): string {
  return `Crafts of Joy <${gmailUser}>`;
}

function getTransporter(): Transporter {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeErrorMessage(err: unknown): string {
  const raw =
    err instanceof Error ? err.message : "Failed to send email via Gmail SMTP";
  // Ensure credentials are never echoed in logs or stored error messages
  return raw
    .replaceAll(gmailAppPassword || "__never__", "[REDACTED]")
    .replaceAll(gmailUser || "__never__", "[REDACTED]")
    .slice(0, 240);
}

export function renderEmailTemplate(
  template: EmailTemplate,
  order: Order
): { subject: string; body: string } {
  const assignedMess = order.is_self_gift
    ? order.mess
    : getMessFromHostel(order.recipient_hostel, order.mess);

  const itemsSummary = order.items
    .map((item) => `${item.name} × ${item.quantity}`)
    .join(", ");

  const replacePlaceholders = (text: string) =>
    text
      .replaceAll("[Stall name]", assignedMess)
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

/**
 * Renders the buyer's order confirmation email using the existing Crafts of Joy
 * order structure and styling. Preserves customer name, order ID, items,
 * quantities, total amount, and delivery/collection details.
 */
export function renderOrderConfirmationEmail(order: Order): {
  subject: string;
  body: string;
} {
  const itemLines = order.items
    .map(
      (item) =>
        `- ${item.name} × ${item.quantity} (${formatINR(item.price * item.quantity)})`
    )
    .join("\n");

  const assignedMess = order.is_self_gift
    ? order.mess
    : getMessFromHostel(order.recipient_hostel, order.mess);

  const deliveryDetails = order.is_self_gift
    ? `Self-Gift — Collect on the spot at ${assignedMess}`
    : `Pickup Stall: ${assignedMess} (Assigned from Hostel ${order.recipient_hostel})\nAnonymous Gift — Please collect tomorrow from the ${assignedMess} stall.`;

  const subject = `Order Confirmed: ${order.order_code} — Crafts of Joy`;
  const body = [
    `Hi ${order.buyer_name},`,
    "",
    `Thank you for your order! Your Crafts of Joy order (${order.order_code}) has been confirmed.`,
    "",
    "Order Summary:",
    `Order ID: ${order.order_code}`,
    itemLines,
    `Total Amount: ${formatINR(order.subtotal)} (to be deducted from your campus account — no online payment)`,
    "",
    "Delivery Details:",
    deliveryDetails,
    "",
    order.is_self_gift
      ? "Please show your order code or printed receipt at the stall to collect your items."
      : "Your gift remains anonymous. The recipient will be notified via our end-of-day collection email.",
  ].join("\n");

  return { subject, body };
}

function buildEmailHtml(body: string): string {
  return `
    <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; padding: 32px; background: #fbf7f0; border: 1px solid #e7ddd1; border-radius: 12px; color: #2c1e16;">
      <h2 style="color: #c04520; margin-top: 0;">Crafts of Joy</h2>
      <div style="font-family: system-ui, sans-serif; line-height: 1.6; white-space: pre-line;">${escapeHtml(body)}</div>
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
  const to = params.to.trim().toLowerCase();
  if (!to) {
    return { ok: false, error: "Missing recipient email address." };
  }

  if (!isEmailConfigured) {
    // Graceful demo fallback when Gmail SMTP env vars are not configured
    console.log("[Email Demo Mode] Gmail SMTP not configured; skipped send.");
    return { ok: true, simulated: true };
  }

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: getSenderAddress(),
      to,
      subject: params.subject,
      text: params.body,
      html: buildEmailHtml(params.body),
    });

    return { ok: true };
  } catch (err) {
    const safeError = sanitizeErrorMessage(err);
    console.error("[Gmail SMTP Error] Single email delivery failed:", safeError);
    return { ok: false, error: safeError };
  }
}

/**
 * Sends a single anonymous batch email with all recipients in BCC via Gmail SMTP.
 * The `to` address is set to GMAIL_USER so recipients cannot see each other.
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

  if (!isEmailConfigured) {
    console.log(
      `[Email Demo Mode] Gmail SMTP not configured; skipped BCC batch (${uniqueBcc.length} recipients).`
    );
    return { ok: true, simulated: true };
  }

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: getSenderAddress(),
      to: gmailUser,
      bcc: uniqueBcc,
      subject: params.subject,
      text: params.body,
      html: buildEmailHtml(params.body),
    });

    return { ok: true };
  } catch (err) {
    const safeError = sanitizeErrorMessage(err);
    console.error("[Gmail SMTP Error] Batch BCC delivery failed:", safeError);
    return { ok: false, error: safeError };
  }
}
