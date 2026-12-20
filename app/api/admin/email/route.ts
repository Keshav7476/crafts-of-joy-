import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getEmailLogById,
  getEmailLogs,
  getEmailTemplate,
  getPendingEmailOrders,
  logEmail,
  markOrdersEmailBatchSent,
  updateEmailTemplate,
} from "@/lib/store";
import {
  isEmailConfigured,
  renderBatchEmailTemplate,
  sendBatchBccEmail,
  sendGiftEmail,
} from "@/lib/email";
import { MESSES, getMessFromHostel } from "@/lib/constants";
import { MessName } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [logs, template, pendingOrders] = await Promise.all([
    getEmailLogs(),
    getEmailTemplate(),
    getPendingEmailOrders(),
  ]);

  return NextResponse.json({
    logs,
    template,
    pendingOrders,
    smtpConfigured: isEmailConfigured,
  });
}

export async function PUT(req: NextRequest) {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { subject, body } = await req.json();
  if (!subject || !body) {
    return NextResponse.json(
      { error: "Subject and body are required." },
      { status: 400 }
    );
  }

  const template = await updateEmailTemplate({
    subject: String(subject).trim(),
    body: String(body),
  });
  return NextResponse.json({ template });
}

export async function POST(req: NextRequest) {
  const session = await isAdminAuthenticated();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = await req.json();

  // Mode 1: Mark End-of-Day Gmail BCC Packet as Sent (manual Gmail compose)
  if (payload.action === "mark_batch_sent") {
    const messFilter = (payload.mess || "ALL") as MessName | "ALL";
    const pending = await getPendingEmailOrders();

    const selectedOrders =
      messFilter === "ALL"
        ? pending
        : MESSES.includes(messFilter)
        ? pending.filter(
            (o) =>
              (o.is_self_gift
                ? o.mess
                : getMessFromHostel(o.recipient_hostel, o.mess)) === messFilter
          )
        : [];

    if (selectedOrders.length === 0) {
      return NextResponse.json(
        { error: "No pending undelivered orders in this queue." },
        { status: 400 }
      );
    }

    const bccEmails = Array.from(
      new Set(
        selectedOrders
          .map((o) => o.recipient_email.trim().toLowerCase())
          .filter(Boolean)
      )
    );

    const template = await getEmailTemplate();
    const stallLabel =
      messFilter === "ALL" ? "A Mess / C Mess / D Mess" : messFilter;
    const { subject, body } = renderBatchEmailTemplate(template, stallLabel);
    const batchId = `PACKET-${crypto.randomInt(1000, 9999)}-${Date.now()
      .toString()
      .slice(-4)}`;

    const newLog = await logEmail({
      order_id: null,
      order_code: batchId,
      recipient_email: `Gmail BCC (${bccEmails.length} recipients)`,
      subject,
      body,
      status: "sent",
      error_message: null,
      batch_id: batchId,
      recipient_count: bccEmails.length,
      bcc_recipients: bccEmails,
      mess_label: messFilter === "ALL" ? "All Stalls" : messFilter,
    });

    await markOrdersEmailBatchSent(
      selectedOrders.map((o) => o.id),
      batchId
    );

    return NextResponse.json({
      ok: true,
      batchId,
      recipientCount: bccEmails.length,
      ordersMarkedSent: selectedOrders.length,
      log: newLog,
    });
  }

  // Mode 2: Send End-of-Day BCC Batch Packet via Gmail SMTP
  if (payload.action === "send_batch") {
    const messFilter = (payload.mess || "ALL") as MessName | "ALL";
    const pending = await getPendingEmailOrders();

    const selectedOrders =
      messFilter === "ALL"
        ? pending
        : MESSES.includes(messFilter)
        ? pending.filter(
            (o) =>
              (o.is_self_gift
                ? o.mess
                : getMessFromHostel(o.recipient_hostel, o.mess)) === messFilter
          )
        : [];

    if (selectedOrders.length === 0) {
      return NextResponse.json(
        { error: "No pending undelivered orders in this queue." },
        { status: 400 }
      );
    }

    const bccEmails = Array.from(
      new Set(
        selectedOrders
          .map((o) => o.recipient_email.trim().toLowerCase())
          .filter(Boolean)
      )
    );

    const template = await getEmailTemplate();
    const stallLabel =
      messFilter === "ALL" ? "A Mess / C Mess / D Mess" : messFilter;
    const { subject, body } = renderBatchEmailTemplate(template, stallLabel);
    const batchId = `BATCH-${crypto.randomInt(1000, 9999)}-${Date.now()
      .toString()
      .slice(-4)}`;

    const sendRes = await sendBatchBccEmail({
      bcc: bccEmails,
      subject,
      body,
    });

    const newLog = await logEmail({
      order_id: null,
      order_code: batchId,
      recipient_email: `BCC (${bccEmails.length} recipients)`,
      subject,
      body,
      status: sendRes.ok ? "sent" : "failed",
      error_message: sendRes.error || null,
      batch_id: batchId,
      recipient_count: bccEmails.length,
      bcc_recipients: bccEmails,
      mess_label: messFilter === "ALL" ? "All Stalls" : messFilter,
    });

    // Only mark these orders as sent when the batch succeeds,
    // so new orders coming in after this go into the NEXT packet!
    if (sendRes.ok) {
      await markOrdersEmailBatchSent(
        selectedOrders.map((o) => o.id),
        batchId
      );
    }

    return NextResponse.json({
      ok: sendRes.ok,
      batchId,
      recipientCount: bccEmails.length,
      ordersMarkedSent: sendRes.ok ? selectedOrders.length : 0,
      simulated: Boolean(sendRes.simulated),
      log: newLog,
      error: sendRes.error,
    });
  }

  // Mode 2: Resend a failed batch/single email log
  const { logId } = payload;
  if (!logId) {
    return NextResponse.json({ error: "Missing logId." }, { status: 400 });
  }

  const existing = await getEmailLogById(logId);
  if (!existing) {
    return NextResponse.json({ error: "Email log not found." }, { status: 404 });
  }

  const isBatch =
    Array.isArray(existing.bcc_recipients) &&
    existing.bcc_recipients.length > 0;

  const res = isBatch
    ? await sendBatchBccEmail({
        bcc: existing.bcc_recipients!,
        subject: existing.subject,
        body: existing.body,
      })
    : await sendGiftEmail({
        to: existing.recipient_email,
        subject: existing.subject,
        body: existing.body,
      });

  const newLog = await logEmail({
    order_id: existing.order_id,
    order_code: existing.order_code,
    recipient_email: existing.recipient_email,
    subject: existing.subject,
    body: existing.body,
    status: res.ok ? "sent" : "failed",
    error_message: res.error || null,
    batch_id: existing.batch_id,
    recipient_count: existing.recipient_count,
    bcc_recipients: existing.bcc_recipients,
    mess_label: existing.mess_label,
  });

  return NextResponse.json({ ok: res.ok, log: newLog, error: res.error });
}
