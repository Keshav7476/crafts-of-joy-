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
  Panel,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui";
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
  const [gmailOpenedForFilter, setGmailOpenedForFilter] = useState<string | null>(
    null
  );
  const [copiedBcc, setCopiedBcc] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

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
        text: "Could not copy automatically. Select the email addresses above and copy them manually.",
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
      text: `Opened Gmail compose with ${uniqueBccEmails.length} recipient(s) in BCC. After you send the email in Gmail, select Mark packet sent below.`,
    });
  }

  async function handleMarkPacketSent() {
    if (uniqueBccEmails.length === 0) return;
    const ok = confirm(
      `Confirm that you sent the Gmail BCC email to ${uniqueBccEmails.length} recipient(s) for ${messFilter}?`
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
          text: `Closed packet ${data.batchId} (${data.recipientCount} recipients, ${data.ordersMarkedSent} orders). New orders enter the next packet automatically.`,
        });
      }
      await loadData();
    } catch {
      setMessage({
        type: "err",
        text: "Network error while closing email packet. Please try again.",
      });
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
          : `Resend failed: ${data.error || "Please try again."}`,
      });
      await loadData();
    } finally {
      setResendingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-heading font-semibold text-ink">
            Collection emails
          </h1>
          <p className="mt-1 text-body text-ink-2">
            Queue undelivered orders and notify recipients together in one BCC
            email packet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="success">
            <Mail className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            Gmail BCC ready
          </Badge>
          <Button variant="quiet" onClick={loadData} loading={loading}>
            {!loading && (
              <RefreshCw className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            )}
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
      <Panel className="space-y-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/[0.16] pb-6">
          <div>
            <h2 className="font-display text-subheading font-semibold text-ink">
              Current unsent packet
            </h2>
            <p className="mt-1 text-body text-ink-2">
              Confirmed undelivered gifts queued for anonymous pickup notice.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 w-full sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            {MESSES.map((m) => {
              const count = pendingOrders.filter(
                (o) => (o.mess || getMessFromHostel(o.recipient_hostel)) === m
              ).length;
              const active = messFilter === m;
              return (
                <Button
                  key={m}
                  variant={active ? "primary" : "quiet"}
                  onClick={() => setMessFilter(m)}
                >
                  {m} ({count})
                </Button>
              );
            })}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="space-y-2 py-8 text-center">
            <CheckCircle2
              className="mx-auto h-6 w-6 stroke-[1.75] text-success-text"
              aria-hidden="true"
            />
            <p className="text-body font-semibold text-ink">
              Packet is empty. All orders are caught up.
            </p>
            <p className="text-small text-ink-2">
              New orders placed for {messFilter} will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-3 rounded-2xl bg-soft/60 p-4">
              <div className="flex items-center gap-2 text-small font-semibold text-ink">
                <Users
                  className="h-5 w-5 stroke-[1.75] text-accent-text"
                  aria-hidden="true"
                />
                <span>
                  BCC recipients ({uniqueBccEmails.length} unique across{" "}
                  {filteredOrders.length} orders)
                </span>
              </div>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                {uniqueBccEmails.map((email) => (
                  <span
                    key={email}
                    className="break-all rounded-full bg-paper px-3 py-1 text-small text-ink"
                  >
                    {email}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-small text-ink-2">
                Recipients are added in BCC so no buyer or recipient sees other
                emails.{smtpConfigured ? " Gmail SMTP is configured." : ""}
              </p>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                <Button variant="secondary" onClick={handleCopyBcc}>
                  <Copy className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  {copiedBcc ? "Copied" : "Copy BCC list"}
                </Button>
                <Button
                  variant="primary"
                  onClick={handleOpenGmail}
                  disabled={uniqueBccEmails.length === 0}
                >
                  <ExternalLink
                    className="h-5 w-5 stroke-[1.75]"
                    aria-hidden="true"
                  />
                  Open Gmail ({uniqueBccEmails.length})
                </Button>
                <Button
                  variant={
                    gmailOpenedForFilter === messFilter ? "primary" : "quiet"
                  }
                  loading={sendingBatch}
                  onClick={handleMarkPacketSent}
                  disabled={uniqueBccEmails.length === 0}
                >
                  <CheckCircle2
                    className="h-5 w-5 stroke-[1.75]"
                    aria-hidden="true"
                  />
                  {sendingBatch ? "Saving" : "Mark packet sent"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Panel>

      {/* Sent / Failed Packet History Log */}
      <Table>
        <TableHead>
          <tr>
            <TableHeaderCell>Packet</TableHeaderCell>
            <TableHeaderCell>Stall</TableHeaderCell>
            <TableHeaderCell>Recipients</TableHeaderCell>
            <TableHeaderCell>Time</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell className="text-right">Action</TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {logs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-12 text-center text-ink-2">
                No email packets sent yet.
              </TableCell>
            </TableRow>
          ) : (
            logs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-semibold text-accent-text whitespace-nowrap">
                  {log.batch_id || log.order_code}
                </TableCell>
                <TableCell className="font-semibold text-ink">
                  {log.mess_label || "All"}
                </TableCell>
                <TableCell className="text-ink">
                  {log.recipient_email}
                  {log.bcc_recipients && log.bcc_recipients.length > 0 && (
                    <p className="mt-1 max-w-xs truncate text-small text-ink-2">
                      {log.bcc_recipients.join(", ")}
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-small text-ink-2 whitespace-nowrap">
                  {formatDateTime(log.sent_at)}
                </TableCell>
                <TableCell>
                  <Badge variant={log.status === "sent" ? "success" : "danger"}>
                    {log.status === "sent" ? "Sent" : "Failed"}
                  </Badge>
                  {log.error_message && (
                    <p className="mt-1 text-small text-danger-text">
                      {log.error_message}
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {log.status === "failed" && (
                    <Button
                      variant="quiet"
                      loading={resendingId === log.id}
                      onClick={() => resendEmail(log.id)}
                    >
                      <RotateCcw
                        className="h-5 w-5 stroke-[1.75]"
                        aria-hidden="true"
                      />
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
