import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAllOrders } from "@/lib/store";
import { formatDateTime } from "@/lib/constants";
import { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

function xmlEscape(val: string | number): string {
  return String(val ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function getRowStyle(order: Order): string {
  if (order.status === "Delivered") return "DeliveredRow";
  if (order.status === "Cancelled") return "CancelledRow";
  return "UndeliveredRow";
}

function getDeliveryLabel(order: Order): string {
  if (order.status === "Delivered") return "Delivered";
  if (order.status === "Cancelled") return "Cancelled";
  return "Undelivered";
}

function buildCell(value: string | number, styleId: string, isNumber = false): string {
  const type = isNumber ? "Number" : "String";
  return `<Cell ss:StyleID="${styleId}"><Data ss:Type="${type}">${xmlEscape(value)}</Data></Cell>`;
}

function buildWorksheet(
  name: string,
  headers: string[],
  rows: { style: string; cells: { value: string | number; isNumber?: boolean }[] }[]
): string {
  const headerRow = `<Row>${headers
    .map((h) => buildCell(h, "HeaderRow"))
    .join("")}</Row>`;

  const bodyRows = rows
    .map(
      (r) =>
        `<Row>${r.cells
          .map((c) => buildCell(c.value, r.style, Boolean(c.isNumber)))
          .join("")}</Row>`
    )
    .join("");

  return `<Worksheet ss:Name="${xmlEscape(name)}"><Table>${headerRow}${bodyRows}</Table></Worksheet>`;
}

export async function GET() {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = (await getAllOrders()).filter((o) => o.status !== "Cancelled");

  const allDetailsHeaders = [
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

  const buyerOnlyHeaders = [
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

  const allDetailsRows = orders.map((order) => {
    const itemParts = order.items.map((i) => `${i.name} x${i.quantity}`);
    if (order.soj_enabled) itemParts.push("SoJ");
    const itemsText = itemParts.join(", ");
    return {
      style: getRowStyle(order),
      cells: [
        { value: order.order_code },
        { value: formatDateTime(order.created_at) },
        { value: order.mess },
        { value: order.buyer_name },
        { value: order.buyer_id },
        { value: order.buyer_email },
        { value: order.buyer_phone },
        { value: order.is_self_gift ? "Self (At Stall)" : order.recipient_name },
        { value: order.is_self_gift ? order.buyer_id : order.recipient_id },
        { value: order.is_self_gift ? order.buyer_email : order.recipient_email },
        { value: order.is_self_gift ? order.mess : order.recipient_hostel },
        { value: order.is_self_gift ? order.buyer_phone : order.recipient_phone },
        { value: itemsText },
        { value: order.subtotal, isNumber: true },
        { value: getDeliveryLabel(order) },
      ],
    };
  });

  const buyerOnlyRows = orders.map((order) => {
    const itemParts = order.items.map((i) => `${i.name} x${i.quantity}`);
    if (order.soj_enabled) itemParts.push("SoJ");
    const itemsText = itemParts.join(", ");
    return {
      style: getRowStyle(order),
      cells: [
        { value: order.order_code },
        { value: formatDateTime(order.created_at) },
        { value: order.buyer_name },
        { value: order.buyer_id },
        { value: order.buyer_email },
        { value: order.buyer_phone },
        { value: itemsText },
        { value: order.subtotal, isNumber: true },
        { value: getDeliveryLabel(order) },
      ],
    };
  });

  const workbookXml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="HeaderRow">
      <Font ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#2C1E16" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="DeliveredRow">
      <Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/>
      <Font ss:Color="#14532D"/>
    </Style>
    <Style ss:ID="UndeliveredRow">
      <Interior ss:Color="#FEE2E2" ss:Pattern="Solid"/>
      <Font ss:Color="#7F1D1D"/>
    </Style>
    <Style ss:ID="CancelledRow">
      <Interior ss:Color="#F3F4F6" ss:Pattern="Solid"/>
      <Font ss:Color="#4B5563"/>
    </Style>
  </Styles>
  ${buildWorksheet("All Details", allDetailsHeaders, allDetailsRows)}
  ${buildWorksheet("Buyer Only", buyerOnlyHeaders, buyerOnlyRows)}
</Workbook>`;

  return new NextResponse(workbookXml, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.ms-excel; charset=utf-8",
      "Content-Disposition": 'attachment; filename="crafts-of-joy-orders.xls"',
      "Cache-Control": "no-store",
    },
  });
}
