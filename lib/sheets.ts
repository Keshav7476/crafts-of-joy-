import { google, sheets_v4 } from "googleapis";
import { Order } from "./types";
import { formatDateTime } from "./constants";

const sheetId =
  process.env.GOOGLE_SHEET_ID ||
  "1-DnQQMRAau2hFa-jAlB6Q0oLBSk3irLHXpt5YZZ3hxo";
const allDetailsTab = process.env.GOOGLE_SHEET_TAB || "Orders";
const buyerOnlyTab = process.env.GOOGLE_SHEET_BUYER_TAB || "Buyer Summary";
const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "";
const privateKey = (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n");

export const GOOGLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${sheetId}/edit`;
export const isSheetsConfigured = Boolean(sheetId && clientEmail && privateKey);

const ALL_DETAILS_HEADERS = [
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
];

const BUYER_ONLY_HEADERS = [
  "Order Code",
  "Date & Time",
  "Buyer Name",
  "Student ID",
  "Email ID",
  "Phone",
  "Product Details",
  "Amount (INR)",
  "Delivery Status",
];

function getSheetsClient(): sheets_v4.Sheets {
  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

async function ensureTabExists(
  sheets: sheets_v4.Sheets,
  tabName: string
): Promise<number | null> {
  const meta = await sheets.spreadsheets.get({
    spreadsheetId: sheetId,
    fields: "sheets.properties(sheetId,title)",
  });
  const existing = (meta.data.sheets || []).find(
    (s) => s.properties?.title === tabName
  );
  if (existing?.properties?.sheetId !== undefined && existing.properties.sheetId !== null) {
    return existing.properties.sheetId;
  }

  const res = await sheets.spreadsheets.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: {
      requests: [{ addSheet: { properties: { title: tabName } } }],
    },
  });
  return res.data.replies?.[0]?.addSheet?.properties?.sheetId ?? null;
}

async function upsertSheetRow(params: {
  sheets: sheets_v4.Sheets;
  tabName: string;
  headers: string[];
  orderCode: string;
  row: (string | number)[];
  endColLetter: string;
}) {
  const { sheets, tabName, headers, orderCode, row, endColLetter } = params;

  const existing = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: `'${tabName}'!A:A`,
  });
  const values = existing.data.values || [];

  if (values.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `'${tabName}'!A1:${endColLetter}1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [headers] },
    });
  }

  const rowIndex = values.findIndex((r) => r[0] === orderCode);
  if (rowIndex >= 0) {
    const sheetRowNumber = rowIndex + 1;
    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `'${tabName}'!A${sheetRowNumber}:${endColLetter}${sheetRowNumber}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [row] },
    });
  } else {
    await sheets.spreadsheets.values.append({
      spreadsheetId: sheetId,
      range: `'${tabName}'!A:${endColLetter}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [row] },
    });
  }
}

/**
 * Syncs an order to TWO tabs in Google Sheets:
 * 1. `Orders` (All Details: Buyer + Recipient + Items + Amount + Delivery Status)
 * 2. `Buyer Summary` (Buyer Only: Buyer Name, ID, Email ID, Phone, Products, Amount, Status — no recipient details)
 */
export async function syncOrderToGoogleSheet(
  order: Order
): Promise<{ ok: boolean; error?: string; simulated?: boolean }> {
  if (!isSheetsConfigured || order.status === "Cancelled") {
    return { ok: true, simulated: !isSheetsConfigured };
  }

  try {
    const sheets = getSheetsClient();
    const itemsText = order.items
      .map((i) => `${i.name} x${i.quantity}`)
      .join(", ");
    const deliveryStatus =
      order.status === "Delivered" ? "Delivered" : "Undelivered";

    // Ensure both tabs exist
    await ensureTabExists(sheets, allDetailsTab);
    await ensureTabExists(sheets, buyerOnlyTab);

    // Sheet 1: All Buyer + Recipient Details
    const allDetailsRow: (string | number)[] = [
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
      deliveryStatus,
    ];

    // Sheet 2: Buyer Only (No Recipient Details)
    const buyerOnlyRow: (string | number)[] = [
      order.order_code,
      formatDateTime(order.created_at),
      order.buyer_name,
      order.buyer_id,
      order.buyer_email,
      order.buyer_phone,
      itemsText,
      order.subtotal,
      deliveryStatus,
    ];

    await Promise.all([
      upsertSheetRow({
        sheets,
        tabName: allDetailsTab,
        headers: ALL_DETAILS_HEADERS,
        orderCode: order.order_code,
        row: allDetailsRow,
        endColLetter: "O",
      }),
      upsertSheetRow({
        sheets,
        tabName: buyerOnlyTab,
        headers: BUYER_ONLY_HEADERS,
        orderCode: order.order_code,
        row: buyerOnlyRow,
        endColLetter: "I",
      }),
    ]);

    return { ok: true };
  } catch (err) {
    console.error("[Google Sheets Sync Error]", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Sheet sync failed",
    };
  }
}

export async function syncAllOrdersToGoogleSheet(
  orders: Order[]
): Promise<{ ok: boolean; synced: number; error?: string; simulated?: boolean }> {
  if (!isSheetsConfigured) {
    return { ok: true, synced: 0, simulated: true };
  }

  let synced = 0;
  // Sync oldest to newest so rows appear in chronological order (skip cancelled)
  const chronological = [...orders]
    .filter((o) => o.status !== "Cancelled")
    .reverse();
  for (const order of chronological) {
    const res = await syncOrderToGoogleSheet(order);
    if (!res.ok) {
      return { ok: false, synced, error: res.error };
    }
    synced += 1;
  }
  return { ok: true, synced };
}
