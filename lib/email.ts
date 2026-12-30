import fs from "fs";
import path from "path";
import nodemailer, { Transporter } from "nodemailer";
import { formatINR, getMessFromHostel } from "./constants";
import {
  EmailAssetSources,
  INSTAGRAM_ICON_PATH,
  JOGW_LOGO_PATH,
  NIRMAAN_LOGO_PATH,
  SAMRUDDHI_INLINE_PATH,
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

const cachedLogos: Record<string, Buffer | null> = {};

function readPublicLogoBuffer(filename: string): Buffer | null {
  if (filename in cachedLogos) return cachedLogos[filename];
  try {
    const filePath = path.join(process.cwd(), "public", "logos", filename);
    cachedLogos[filename] = fs.readFileSync(filePath);
  } catch {
    cachedLogos[filename] = null;
  }
  return cachedLogos[filename];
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
  assets: EmailAssetSources;
  attachments: {
    filename: string;
    content: Buffer;
    cid: string;
    contentDisposition: "inline";
  }[];
} {
  const attachments: {
    filename: string;
    content: Buffer;
    cid: string;
    contentDisposition: "inline";
  }[] = [];
  const fallbackOrigin = getFallbackOrigin();

  function resolveAsset(
    filename: string,
    cid: string,
    publicPath: string
  ): string {
    const buf = readPublicLogoBuffer(filename);
    if (buf) {
      attachments.push({
        filename,
        content: buf,
        cid,
        contentDisposition: "inline",
      });
      return `cid:${cid}`;
    }
    return `${fallbackOrigin}${publicPath}`;
  }

  return {
    assets: {
      nirmaanLogo: resolveAsset(
        "nirmaan-logo.png",
        "nirmaan-logo",
        NIRMAAN_LOGO_PATH
      ),
      jogwLogo: resolveAsset("jogw-logo.png", "jogw-logo", JOGW_LOGO_PATH),
      samruddhiInline: resolveAsset(
        "samruddhi-logo-inline.png",
        "samruddhi-logo-inline",
        SAMRUDDHI_INLINE_PATH
      ),
      instagramIcon: resolveAsset(
        "instagram-icon.png",
        "instagram-icon",
        INSTAGRAM_ICON_PATH
      ),
    },
    attachments,
  };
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
    const { assets, attachments } = getEmailLogoPayload();
    await transporter.sendMail({
      from: getSenderAddress(),
      to,
      subject: params.subject,
      text: params.body,
      html: buildFormattedEmailHtml(params.body, assets),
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
    const { assets, attachments } = getEmailLogoPayload();
    await transporter.sendMail({
      from: getSenderAddress(),
      to: gmailUser,
      bcc: uniqueBcc,
      subject: params.subject,
      text: params.body,
      html: buildFormattedEmailHtml(params.body, assets),
      attachments,
    });

    return { ok: true };
  } catch (err) {
    const safeError = sanitizeErrorMessage(err);
    console.error("[Gmail SMTP Error] Batch BCC delivery failed:", safeError);
    return { ok: false, error: safeError };
  }
}
