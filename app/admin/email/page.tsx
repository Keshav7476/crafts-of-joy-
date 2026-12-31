"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Mail,
  RefreshCw,
  RotateCcw,
  Users,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Panel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui";
import { AdminShell } from "@/components/AdminShell";
import {
  DEFAULT_EMAIL_TEMPLATE,
  MESSES,
  formatDateTime,
  getMessFromHostel,
} from "@/lib/constants";
import {
  INSTAGRAM_ICON_PATH,
  JOGW_LOGO_PATH,
  NIRMAAN_LOGO_PATH,
  SAMRUDDHI_INLINE_PATH,
  buildFormattedEmailHtml,
} from "@/lib/email-html";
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
  const [copiedEmailHtml, setCopiedEmailHtml] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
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

  const filledSubject = useMemo(
    () => DEFAULT_EMAIL_TEMPLATE.subject.replaceAll("[Stall name]", messFilter),
    [messFilter]
  );

  const filledBody = useMemo(
    () => DEFAULT_EMAIL_TEMPLATE.body.replaceAll("[Stall name]", messFilter),
    [messFilter]
  );

  const previewHtml = useMemo(
    () =>
      buildFormattedEmailHtml(filledBody, {
        nirmaanLogo: NIRMAAN_LOGO_PATH,
        jogwLogo: JOGW_LOGO_PATH,
        samruddhiInline: SAMRUDDHI_INLINE_PATH,
        instagramIcon: INSTAGRAM_ICON_PATH,
      }),
    [filledBody]
  );

  function getPublicOrigin(): string {
    const envUrl = (process.env.NEXT_PUBLIC_APP_URL || "")
      .trim()
      .replace(/\/$/, "");
    if (envUrl && /^https:\/\//i.test(envUrl) && !envUrl.includes("localhost")) {
      return envUrl;
    }
    if (
      typeof window !== "undefined" &&
      window.location.protocol === "https:" &&
      !window.location.hostname.includes("localhost")
    ) {
      return window.location.origin;
    }
    return "https://crafts-of-joy.vercel.app";
  }

  function buildGmailComposeUrl(): string {
    const params = new URLSearchParams({
      view: "cm",
      fs: "1",
      bcc: uniqueBccEmails.join(","),
      su: filledSubject,
      body: "",
    });
    return `https://mail.google.com/mail/?${params.toString()}`;
  }

  async function handleCopyFormattedEmail() {
    const origin = getPublicOrigin();
    const richHtml = buildFormattedEmailHtml(filledBody, {
      nirmaanLogo: `${origin}${NIRMAAN_LOGO_PATH}`,
      jogwLogo: `${origin}${JOGW_LOGO_PATH}`,
      samruddhiInline: `${origin}${SAMRUDDHI_INLINE_PATH}`,
      instagramIcon: `${origin}${INSTAGRAM_ICON_PATH}`,
    });
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([richHtml], { type: "text/html" }),
            "text/plain": new Blob([filledBody], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(filledBody);
      }
      setCopiedEmailHtml(true);
      setTimeout(() => setCopiedEmailHtml(false), 2500);
      setMessage({
        type: "ok",
        text: "Copied formatted email with Nirmaan logo and clickable links. Paste (Ctrl+V) into the empty Gmail compose body.",
      });
    } catch {
      setMessage({
        type: "err",
        text: "Could not copy formatted email automatically. Preview the email and copy it manually.",
      });
    }
  }

  async function handleCopyBcc() {
    try {
      await navigator.clipboard.writeText(uniqueBccEmails.join(", "));
      setCopiedBcc(true);
      setTimeout(() => setCopiedBcc(false), 2000);
    } catch {
      setMessage({
        type: "err",
        text: "Could not copy automatically. Select the emails above and copy them.",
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
      text: `Opened Gmail compose with ${uniqueBccEmails.length} recipient(s) in BCC (also copied to clipboard). After you send in Gmail, select Mark packet sent below so new orders go into the next packet.`,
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
          text: data.error || "Failed to mark packet as sent. Try again.",
        });
      } else {
        setGmailOpenedForFilter(null);
        setMessage({
          type: "ok",
          text: `Closed packet ${data.batchId} (${data.recipientCount} BCC recipient(s), ${data.ordersMarkedSent} order(s)). New orders now enter the next packet.`,
        });
      }
      await loadData();
    } catch {
      setMessage({ type: "err", text: "Network error while closing packet. Try again." });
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
          : `Resend failed: ${data.error || "Unknown error"}.`,
      });
      await loadData();
    } finally {
      setResendingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <Card padding="lg" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-heading font-semibold text-ink">
              End-of-day BCC email batches
            </h1>
            <p className="mt-1 text-body text-ink-2">
              Queue undelivered orders and send them all at once via BCC so
              every sender stays anonymous.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="successSoft" icon={<Mail className="h-4 w-4" aria-hidden="true" />}>
              Send via Gmail (BCC)
            </Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadData}
              disabled={loading}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              Refresh
            </Button>
          </div>
        </div>

        {message && (
          <Alert variant={message.type === "ok" ? "success" : "danger"}>
            {message.text}
          </Alert>
        )}

        {/* Current Unsent Packet */}
        <div className="space-y-5 border-t hairline-divider pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-subheading font-semibold text-ink">
                Current unsent packet
              </h2>
              <p className="mt-0.5 text-small text-ink-2">
                Confirmed undelivered gifts not yet included in any sent email packet.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 w-full sm:flex sm:w-auto sm:flex-wrap">
              {MESSES.map((m) => {
                const count = pendingOrders.filter(
                  (o) => (o.mess || getMessFromHostel(o.recipient_hostel)) === m
                ).length;
                const active = messFilter === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMessFilter(m)}
                    className={`min-h-[42px] rounded-full px-3.5 text-small font-bold transition whitespace-nowrap ${
                      active
                        ? "bg-accent text-white shadow-accent"
                        : "bg-soft text-ink hover:bg-blob/60"
                    }`}
                  >
                    {m} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <Panel padding="lg" className="text-center bg-soft/35 shadow-none space-y-2">
              <CheckCircle2 className="mx-auto h-8 w-8 text-success" aria-hidden="true" />
              <p className="text-base font-bold text-ink">
                Packet is empty. All caught up.
              </p>
              <p className="text-small text-ink-2">
                New orders placed from now on queue here for the next packet.
              </p>
            </Panel>
          ) : (
            <div className="space-y-5">
              <div className="rounded-2xl bg-soft/50 p-4">
                <div className="flex items-center gap-2 text-small font-bold text-ink mb-2.5">
                  <Users className="h-4 w-4 text-accent-text" aria-hidden="true" />
                  BCC recipients ({uniqueBccEmails.length} unique across {filteredOrders.length} order{filteredOrders.length === 1 ? "" : "s"})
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

              <p className="text-small text-ink-2">
                Gmail opens with recipients in BCC and an empty body. Paste your
                own text directly, or copy the formatted email (logo and links)
                and press Ctrl+V inside Gmail.
                {smtpConfigured ? " Gmail SMTP is ready." : ""}
              </p>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleOpenGmail}
                  disabled={uniqueBccEmails.length === 0}
                  leftIcon={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
                >
                  Open Gmail (BCC {uniqueBccEmails.length})
                </Button>
                <Button
                  variant={gmailOpenedForFilter === messFilter ? "success" : "secondary"}
                  size="sm"
                  onClick={handleMarkPacketSent}
                  disabled={sendingBatch || uniqueBccEmails.length === 0}
                  leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                >
                  {sendingBatch ? "Saving..." : "Mark packet sent"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyFormattedEmail}
                  leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
                >
                  {copiedEmailHtml ? "Copied email" : "Copy email"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyBcc}
                  leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
                >
                  {copiedBcc ? "Copied BCC" : "Copy BCC list"}
                </Button>
                <Button
                  variant="link"
                  onClick={() => setShowPreview((v) => !v)}
                  leftIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
                >
                  {showPreview ? "Hide preview" : "Preview email"}
                </Button>
              </div>

              {showPreview && (
                <div className="rounded-3xl overflow-hidden bg-paper shadow-panel">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline-divider bg-soft/60 px-5 py-3 text-small text-ink-2">
                    <span>
                      <strong className="text-ink">Subject:</strong> {filledSubject}
                    </span>
                    <span className="font-semibold text-accent-text">
                      {messFilter} preview
                    </span>
                  </div>
                  <iframe
                    title={`Formatted Email Preview for ${messFilter}`}
                    srcDoc={`<!doctype html><html><head><meta charset="utf-8" /></head><body style="margin:0;padding:16px;background:white;">${previewHtml}</body></html>`}
                    sandbox="allow-popups allow-popups-to-escape-sandbox"
                    className="w-full h-[460px] sm:h-[560px] border-0 bg-white"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* History Log */}
      <Card padding="none">
        <div className="border-b hairline-divider bg-soft/60 px-6 py-4 font-display text-subheading font-semibold text-ink">
          Sent packets and email history
        </div>

        {/* Mobile History Cards */}
        <div className="divide-y hairline-divider md:hidden">
          {logs.length === 0 ? (
            <p className="px-6 py-10 text-center text-small text-ink-2">
              No email packets sent yet.
            </p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="p-5 space-y-2 text-small">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-accent-text break-all">
                      {log.batch_id || log.order_code}
                    </p>
                    <p className="text-ink-2">
                      {log.mess_label || "All"}, {formatDateTime(log.sent_at)}
                    </p>
                  </div>
                  <Badge variant={log.status === "sent" ? "success" : "danger"} className="capitalize shrink-0">
                    {log.status}
                  </Badge>
                </div>
                <div className="text-ink font-semibold break-words">
                  {log.recipient_email}
                </div>
                {log.bcc_recipients && log.bcc_recipients.length > 0 && (
                  <p className="text-ink-2 break-all">
                    {log.bcc_recipients.join(", ")}
                  </p>
                )}
                {log.error_message && (
                  <p className="text-danger break-words">{log.error_message}</p>
                )}
                {log.status === "failed" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={resendingId === log.id}
                    onClick={() => resendEmail(log.id)}
                    leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                  >
                    Resend
                  </Button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <TableContainer className="rounded-none shadow-none">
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
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-ink-2">
                      No email packets sent yet.
                    </td>
                  </tr>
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
                          <p className="mt-0.5 text-small text-ink-2 truncate max-w-xs">
                            {log.bcc_recipients.join(", ")}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-ink-2 whitespace-nowrap">
                        {formatDateTime(log.sent_at)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={log.status === "sent" ? "success" : "danger"} className="capitalize">
                          {log.status}
                        </Badge>
                        {log.error_message && (
                          <p className="mt-1 text-danger">{log.error_message}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {log.status === "failed" && (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={resendingId === log.id}
                            onClick={() => resendEmail(log.id)}
                            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                          >
                            Resend
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </div>
      </Card>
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
