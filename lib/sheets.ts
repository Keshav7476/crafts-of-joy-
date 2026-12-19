import { google } from "googleapis";
import { Order } from "./types";
import { formatDateTime } from "./constants";

const sheetId =
  process.env.GOOGLE_SHEET_ID ||
  "1-DnQQMRAau2hFa-jAlB6Q0oLBSk3irLHXpt5YZZ3hxo";
const sheetTab = process.env.GOOGLE_SHEET_TAB || "Orders";
const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "";
const privateKey = (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n");

export const GOOGLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${sheetId}/edit`;
export const isSheetsConfigured = Boolean(sheetId && clientEmail && privateKey);

const HEADERS = [
  "Order Code",
  "Date & Time",
  "Mess/Stall",
  "Sender Name",
  "Sender ID",
  "Sender Phone",
  "Recipient Name",
  "Recipient Hostel",
  "Items",
  "Subtotal",
  "Status",
];

function getSheetsClient() {
  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

async function resolveSheetTitle(
  sheets: ReturnType<typeof getSheetsClient>
): Promise<string> {
  const meta = await sheets.spreadsheets.get({
    spreadsheetId: sheetId,
    fields: "sheets.properties.title",
  });
  const titles = (meta.data.sheets || [])
    .map((s) => s.properties?.title)
    .filter((t): t is string => Boolean(t));

  if (titles.includes(sheetTab)) return sheetTab;
  return titles[0] || "Sheet1";
}

/**
 * Appends or updates an order row in Google Sheets.
 * Automatically writes the header row if the sheet is empty.
 *
 * Sheet columns (A:K):
 * Order Code | Date & Time | Mess/Stall | Sender Name | Sender ID | Sender Phone |
 * Recipient Name | Recipient Hostel | Items | Subtotal | Status
 *
 * Conditional formatting tip in Google Sheets:
 *   Apply to range: A2:K
 *   Custom formula: =$K2="Delivered" -> green background
 */
export async function syncOrderToGoogleSheet(
  order: Order
): Promise<{ ok: boolean; error?: string; simulated?: boolean }> {
  if (!isSheetsConfigured) {
    return { ok: true, simulated: true };
  }

  try {
    const sheets = getSheetsClient();
    const tab = await resolveSheetTitle(sheets);
    const itemsText = order.items
      .map((i) => `${i.name} x${i.quantity}`)
      .join(", ");

    const row = [
      order.order_code,
      formatDateTime(order.created_at),
      order.mess,
      order.buyer_name,
      order.buyer_id,
      order.buyer_phone,
      order.is_self_gift ? "Self (At Stall)" : order.recipient_name,
      order.is_self_gift ? order.mess : order.recipient_hostel,
      itemsText,
      order.subtotal,
      order.status,
    ];

    // Look for existing rows in Column A
    const existing = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: `'${tab}'!A:A`,
    });

    const values = existing.data.values || [];

    // If sheet is completely empty, write header row first
    if (values.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId: sheetId,
        range: `'${tab}'!A1:K1`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [HEADERS] },
      });
    }

    const rowIndex = values.findIndex((r) => r[0] === order.order_code);

    if (rowIndex >= 0) {
      const sheetRowNumber = rowIndex + 1;
      await sheets.spreadsheets.values.update({
        spreadsheetId: sheetId,
        range: `'${tab}'!A${sheetRowNumber}:K${sheetRowNumber}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [row] },
      });
    } else {
      await sheets.spreadsheets.values.append({
        spreadsheetId: sheetId,
        range: `'${tab}'!A:K`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [row] },
      });
    }

    return { ok: true };
  } catch (err) {
    console.error("[Google Sheets Sync Error]", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Sheet sync failed",
    };
  }
}
