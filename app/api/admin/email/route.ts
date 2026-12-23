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

  const [allLogs, template, pendingOrders] = await Promise.all([
    getEmailLogs(),
    getEmailTemplate(),
    getPendingEmailOrders(),
  ]);

  // Only show logs for actual mail packets sent from the Admin Mail section
  const logs = allLogs.filter((l) => Boolean(l.batch_id) && l.status === "sent");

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
    const messFilter = payload.mess as MessName;
    if (!MESSES.includes(messFilter)) {
      return NextResponse.json(
        { error: "Please select A Mess, C Mess, or D Mess." },
        { status: 400 }
      );
    }

    const pending = await getPendingEmailOrders();
    const selectedOrders = pending.filter(
      (o) => (o.mess || getMessFromHostel(o.recipient_hostel)) === messFilter
    );

    if (selectedOrders.length === 0) {
      return NextResponse.json(
        { error: `No pending undelivered orders for ${messFilter}.` },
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
    const { subject, body } = renderBatchEmailTemplate(template, messFilter);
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
      mess_label: messFilter,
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
    const messFilter = payload.mess as MessName;
    if (!MESSES.includes(messFilter)) {
      return NextResponse.json(
        { error: "Please select A Mess, C Mess, or D Mess." },
        { status: 400 }
      );
    }

    const pending = await getPendingEmailOrders();
    const selectedOrders = pending.filter(
      (o) => (o.mess || getMessFromHostel(o.recipient_hostel)) === messFilter
    );

    if (selectedOrders.length === 0) {
      return NextResponse.json(
        { error: `No pending undelivered orders for ${messFilter}.` },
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
    const { subject, body } = renderBatchEmailTemplate(template, messFilter);
    const batchId = `BATCH-${crypto.randomInt(1000, 9999)}-${Date.now()
      .toString()
      .slice(-4)}`;

    const sendRes = await sendBatchBccEmail({
      bcc: bccEmails,
      subject,
      body,
    });

    if (!sendRes.ok || sendRes.simulated) {
      return NextResponse.json(
        {
          ok: false,
          error: sendRes.simulated
            ? "Gmail SMTP is not configured. Use 'Open in Gmail' and click 'Mark Packet as Sent'."
            : sendRes.error || "Failed to send batch email.",
        },
        { status: 400 }
      );
    }

    const newLog = await logEmail({
      order_id: null,
      order_code: batchId,
      recipient_email: `BCC (${bccEmails.length} recipients)`,
      subject,
      body,
      status: "sent",
      error_message: null,
      batch_id: batchId,
      recipient_count: bccEmails.length,
      bcc_recipients: bccEmails,
      mess_label: messFilter,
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
      simulated: false,
      log: newLog,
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
