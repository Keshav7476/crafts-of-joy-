import fs from "fs";
import path from "path";
import nodemailer, { Transporter } from "nodemailer";
import { formatINR, getMessFromHostel } from "./constants";
import {
  INSTAGRAM_ICON_PATH,
  NIRMAAN_LOGO_PATH,
  buildFormattedEmailHtml,
} from "./email-html";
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

let cachedNirmaanLogo: Buffer | null | undefined;
let cachedInstagramIcon: Buffer | null | undefined;

function readPublicLogoBuffer(filename: string): Buffer | null {
  try {
    const filePath = path.join(process.cwd(), "public", "logos", filename);
    return fs.readFileSync(filePath);
  } catch {
    return null;
  }
}

function getFallbackOrigin(): string {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "")
    .trim()
    .replace(/\/$/, "");
  return appUrl && /^https:\/\//i.test(appUrl) && !appUrl.includes("localhost")
    ? appUrl
    : "https://crafts-of-joy.vercel.app";
}

function getEmailLogoPayload(): {
  logoSrc: string;
  instagramIconSrc: string;
  attachments: {
    filename: string;
    content: Buffer;
    cid: string;
    contentDisposition: "inline";
  }[];
} {
  if (cachedNirmaanLogo === undefined) {
    cachedNirmaanLogo = readPublicLogoBuffer("nirmaan-logo.png");
  }
  if (cachedInstagramIcon === undefined) {
    cachedInstagramIcon = readPublicLogoBuffer("instagram-icon.png");
  }

  const attachments: {
    filename: string;
    content: Buffer;
    cid: string;
    contentDisposition: "inline";
  }[] = [];
  const fallbackOrigin = getFallbackOrigin();

  let logoSrc = `${fallbackOrigin}${NIRMAAN_LOGO_PATH}`;
  if (cachedNirmaanLogo) {
    logoSrc = "cid:nirmaan-logo";
    attachments.push({
      filename: "nirmaan-logo.png",
      content: cachedNirmaanLogo,
      cid: "nirmaan-logo",
      contentDisposition: "inline",
    });
  }

  let instagramIconSrc = `${fallbackOrigin}${INSTAGRAM_ICON_PATH}`;
  if (cachedInstagramIcon) {
    instagramIconSrc = "cid:instagram-icon";
    attachments.push({
      filename: "instagram-icon.png",
      content: cachedInstagramIcon,
      cid: "instagram-icon",
      contentDisposition: "inline",
    });
  }

  return { logoSrc, instagramIconSrc, attachments };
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
  const assignedMess =
    order.mess || getMessFromHostel(order.recipient_hostel);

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

  const assignedMess =
    order.mess || getMessFromHostel(order.recipient_hostel);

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
    `Total Amount: ${formatINR(order.subtotal)} (to be deducted from your SWD account — no online payment)`,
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
    const { logoSrc, instagramIconSrc, attachments } = getEmailLogoPayload();
    await transporter.sendMail({
      from: getSenderAddress(),
      to,
      subject: params.subject,
      text: params.body,
      html: buildFormattedEmailHtml(params.body, logoSrc, instagramIconSrc),
      attachments,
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
    const { logoSrc, instagramIconSrc, attachments } = getEmailLogoPayload();
    await transporter.sendMail({
      from: getSenderAddress(),
      to: gmailUser,
      bcc: uniqueBcc,
      subject: params.subject,
      text: params.body,
      html: buildFormattedEmailHtml(params.body, logoSrc, instagramIconSrc),
      attachments,
    });

    return { ok: true };
  } catch (err) {
    const safeError = sanitizeErrorMessage(err);
    console.error("[Gmail SMTP Error] Batch BCC delivery failed:", safeError);
    return { ok: false, error: safeError };
  }
}
