"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  RefreshCw,
  RotateCcw,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import {
  Alert,
  Badge,
  Button,
  SolidPanel,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui";
import { EnvelopeArt } from "@/components/artwork";
import {
  DEFAULT_EMAIL_TEMPLATE,
  MESSES,
  formatDateTime,
  getMessFromHostel,
} from "@/lib/constants";
import { EmailLog, MessName, Order } from "@/lib/types";

function EmailContent() {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  const [messFilter, setMessFilter] = useState<MessName>("A Mess");
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sendingBatch, setSendingBatch] = useState(false);
  const [gmailOpenedForFilter, setGmailOpenedForFilter] = useState<string | null>(null);
  const [copiedBcc, setCopiedBcc] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/email", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setLogs(data.logs || []);
      setPendingOrders(data.pendingOrders || []);
      setSmtpConfigured(Boolean(data.smtpConfigured));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredOrders = useMemo(() => {
    return pendingOrders.filter(
      (o) => (o.mess || getMessFromHostel(o.recipient_hostel)) === messFilter
    );
  }, [pendingOrders, messFilter]);

  const uniqueBccEmails = useMemo(
    () =>
      Array.from(
        new Set(
          filteredOrders
            .map((o) => o.recipient_email.trim().toLowerCase())
            .filter(Boolean)
        )
      ),
    [filteredOrders]
  );

  function buildGmailComposeUrl(): string {
    const filledSubject = DEFAULT_EMAIL_TEMPLATE.subject.replaceAll(
      "[Stall name]",
      messFilter
    );
    const filledBody = DEFAULT_EMAIL_TEMPLATE.body.replaceAll(
      "[Stall name]",
      messFilter
    );

    const params = new URLSearchParams({
      view: "cm",
      fs: "1",
      bcc: uniqueBccEmails.join(","),
      su: filledSubject,
      body: filledBody,
    });
    return `https://mail.google.com/mail/?${params.toString()}`;
  }

  async function handleCopyBcc() {
    try {
      await navigator.clipboard.writeText(uniqueBccEmails.join(", "));
      setCopiedBcc(true);
      setTimeout(() => setCopiedBcc(false), 2000);
    } catch {
      setMessage({
        type: "err",
        text: "Could not copy automatically. Please select the emails above and copy them.",
      });
    }
  }

  async function handleOpenGmail() {
    if (uniqueBccEmails.length === 0) return;
    try {
      await navigator.clipboard.writeText(uniqueBccEmails.join(", "));
    } catch {
      // ignore clipboard errors
    }

    const url = buildGmailComposeUrl();
    window.open(url, "_blank", "noopener,noreferrer");
    setGmailOpenedForFilter(messFilter);
    setMessage({
      type: "ok",
      text: `Opened Gmail compose with ${uniqueBccEmails.length} recipient(s) in BCC (also copied to clipboard). After you click Send in Gmail, click "Mark Packet as Sent" below so new orders go into the next packet.`,
    });
  }

  async function handleMarkPacketSent() {
    if (uniqueBccEmails.length === 0) return;
    const ok = confirm(
      `Confirm that you sent the Gmail BCC email to ${uniqueBccEmails.length} recipient(s) for ${messFilter}?\n\nThese ${filteredOrders.length} order(s) will be marked as emailed so any new orders go into the next packet.`
    );
    if (!ok) return;

    setSendingBatch(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_batch_sent", mess: messFilter }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMessage({
          type: "err",
          text: data.error || "Failed to mark packet as sent.",
        });
      } else {
        setGmailOpenedForFilter(null);
        setMessage({
          type: "ok",
          text: `Closed packet ${data.batchId} (${data.recipientCount} BCC recipient(s), ${data.ordersMarkedSent} order(s)). Any new orders placed from now on will go into the next packet!`,
        });
      }
      await loadData();
    } catch {
      setMessage({ type: "err", text: "Network error while closing packet." });
    } finally {
      setSendingBatch(false);
    }
  }

  async function resendEmail(logId: string) {
    setResendingId(logId);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logId }),
      });
      const data = await res.json();
      setMessage({
        type: data.ok ? "ok" : "err",
        text: data.ok
          ? "Batch email resent successfully."
          : `Resend failed: ${data.error || "Unknown error"}`,
      });
      await loadData();
    } finally {
      setResendingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-wood-900">
            End-of-Day BCC Email Batches
          </h1>
          <p className="text-sm text-wood-700">
            Queue undelivered orders and send them all at once via{" "}
            <strong>BCC</strong> (anonymous). Once sent, that packet is closed
            and new orders automatically enter the next packet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Send via Gmail (BCC)
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={loadData}
            loading={loading}
          >
            {!loading && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            Refresh
          </Button>
        </div>
      </div>

      {message && (
        <Alert variant={message.type === "ok" ? "success" : "danger"}>
          {message.text}
        </Alert>
      )}

      {/* Pending BCC Packet Card */}
      <SolidPanel className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <EnvelopeArt className="h-10 w-10 shrink-0" />
            <div>
              <h2 className="font-display text-2xl text-wood-900">
                Current Unsent Packet
              </h2>
              <p className="text-xs text-wood-700">
                Confirmed (<strong>Placed</strong>) undelivered gifts not yet
                included in any sent email packet.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MESSES.map((m) => {
              const count = pendingOrders.filter(
                (o) => (o.mess || getMessFromHostel(o.recipient_hostel)) === m
              ).length;
              const active = messFilter === m;
              return (
                <Button
                  key={m}
                  size="sm"
                  variant={active ? "primary" : "secondary"}
                  onClick={() => setMessFilter(m)}
                >
                  {m} Mail ({count})
                </Button>
              );
            })}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-wood-200 bg-white p-8 text-center">
            <CheckCircle2
              className="mx-auto mb-2 h-8 w-8 text-success"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-wood-900">
              Packet is empty — all caught up!
            </p>
            <p className="text-xs text-wood-700 mt-1">
              Any new orders placed from now on will automatically queue here for
              the next packet.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white border border-wood-200 p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-wood-700 mb-2">
                <Users className="h-3.5 w-3.5 text-sakura-600" aria-hidden="true" />
                BCC Recipients ({uniqueBccEmails.length} unique email
                {uniqueBccEmails.length === 1 ? "" : "s"} across{" "}
                {filteredOrders.length} order
                {filteredOrders.length === 1 ? "" : "s"}):
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {uniqueBccEmails.map((email) => (
                  <Badge
                    key={email}
                    variant="neutral"
                    className="font-mono text-[11px] px-2.5"
                  >
                    {email}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-wood-700">
                Recipients are placed in <strong>BCC</strong> in Gmail so nobody
                can see anyone else&apos;s email or the sender&apos;s identity.
                {smtpConfigured ? " (Gmail SMTP ready)" : " (No API key needed!)"}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={handleCopyBcc}>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copiedBcc ? "Copied!" : "Copy BCC List"}
                </Button>
                <Button
                  variant="primary"
                  onClick={handleOpenGmail}
                  disabled={uniqueBccEmails.length === 0}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Open in Gmail (BCC {uniqueBccEmails.length})
                </Button>
                <Button
                  variant={gmailOpenedForFilter === messFilter ? "primary" : "secondary"}
                  loading={sendingBatch}
                  onClick={handleMarkPacketSent}
                  disabled={uniqueBccEmails.length === 0}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {sendingBatch ? "Saving..." : "Mark Packet as Sent"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </SolidPanel>

      {/* Sent / Failed Packet History Log */}
      <Table>
        <TableHead>
          <tr>
            <TableHeaderCell>Packet / Order</TableHeaderCell>
            <TableHeaderCell>Stall</TableHeaderCell>
            <TableHeaderCell>Recipients (BCC)</TableHeaderCell>
            <TableHeaderCell>Time</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell className="text-right">Action</TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {logs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-10 text-center text-wood-700">
                No email packets sent yet.
              </TableCell>
            </TableRow>
          ) : (
            logs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-mono text-xs font-semibold text-sakura-600 whitespace-nowrap">
                  {log.batch_id || log.order_code}
                </TableCell>
                <TableCell className="text-xs font-semibold text-wood-900">
                  {log.mess_label || "—"}
                </TableCell>
                <TableCell className="text-xs font-medium text-wood-900">
                  {log.recipient_email}
                  {log.bcc_recipients && log.bcc_recipients.length > 0 && (
                    <p className="mt-0.5 text-[11px] font-mono text-wood-700 truncate max-w-xs">
                      {log.bcc_recipients.join(", ")}
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-xs text-wood-700 whitespace-nowrap">
                  {formatDateTime(log.sent_at)}
                </TableCell>
                <TableCell>
                  <Badge variant={log.status === "sent" ? "success" : "danger"}>
                    {log.status === "sent" ? "Sent" : "Failed"}
                  </Badge>
                  {log.error_message && (
                    <p className="mt-0.5 text-[11px] text-danger">
                      {log.error_message}
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {log.status === "failed" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={resendingId === log.id}
                      onClick={() => resendEmail(log.id)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Resend
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export default function AdminEmailPage() {
  return (
    <AdminShell>
      <EmailContent />
    </AdminShell>
  );
}
