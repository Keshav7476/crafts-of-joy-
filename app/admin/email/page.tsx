"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Mail,
  Package,
  RefreshCw,
  RotateCcw,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { JogwSpinner } from "@/components/JogwLoader";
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
        text: "Copied formatted email (with Nirmaan logo & clickable links)! Paste (Ctrl+V) directly into the empty Gmail compose body.",
      });
    } catch {
      setMessage({
        type: "err",
        text: "Could not copy formatted email automatically. Try previewing and selecting the email manually.",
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
        text: "Could not copy automatically. Please select the emails above and copy them.",
      });
    }
  }

  async function handleOpenGmail() {
    if (uniqueBccEmails.length === 0) return;
    // Also copy BCC list as a handy backup if there are many emails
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
          <h1 className="font-display text-2xl font-bold text-earth-900">
            End-of-Day BCC Email Batches
          </h1>
          <p className="text-sm text-earth-600">
            Queue undelivered orders and send them all at once via{" "}
            <strong>BCC</strong> (anonymous). Once sent, that packet is closed
            and new orders automatically enter the next packet.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700">
            <Mail className="h-3.5 w-3.5" />
            Send via Gmail (BCC)
          </span>
          <button
            type="button"
            onClick={loadData}
            className="btn-secondary text-xs py-2"
          >
            {loading ? (
              <JogwSpinner size="xs" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Refresh
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            message.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Pending BCC Packet Card */}
      <div className="overflow-hidden rounded-2xl border-2 border-terracotta-200 bg-white p-4 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-terracotta-50 text-terracotta-600">
              <Package className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-earth-900">
                Current Unsent Packet
              </h2>
              <p className="text-xs text-earth-600">
                Confirmed (<strong>Placed</strong>) undelivered gifts not yet
                included in any sent email packet.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 w-full sm:flex sm:w-auto sm:flex-wrap sm:items-center">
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
                  className={`rounded-lg px-2 sm:px-3 py-2 sm:py-1.5 text-[11px] sm:text-xs font-semibold border transition text-center ${
                    active
                      ? "bg-terracotta-600 border-terracotta-600 text-white"
                      : "bg-cream border-earth-200 text-earth-700 hover:bg-earth-100"
                  }`}
                >
                  {m} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-earth-200 bg-cream p-8 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-600/70" />
            <p className="text-sm font-semibold text-earth-900">
              Packet is empty — all caught up!
            </p>
            <p className="text-xs text-earth-600 mt-1">
              Any new orders placed from now on will automatically queue here for
              the next packet.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-cream border border-earth-200 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-earth-700 mb-2">
                <Users className="h-3.5 w-3.5 text-terracotta-600" />
                BCC Recipients ({uniqueBccEmails.length} unique email
                {uniqueBccEmails.length === 1 ? "" : "s"} across{" "}
                {filteredOrders.length} order
                {filteredOrders.length === 1 ? "" : "s"}):
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {uniqueBccEmails.map((email) => (
                  <span
                    key={email}
                    className="break-all rounded-full bg-white border border-earth-200 px-2.5 py-0.5 font-mono text-[11px] text-earth-800"
                  >
                    {email}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-earth-600">
                Recipients are placed in <strong>BCC</strong> in Gmail so nobody
                can see anyone else&apos;s email or the sender&apos;s identity.
                {smtpConfigured ? " (Gmail SMTP ready)" : " (No API key needed!)"}
              </p>
              <div className="flex flex-col gap-2 w-full sm:flex-row sm:flex-wrap sm:items-center sm:w-auto">
                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="btn-secondary w-full sm:w-auto text-xs py-2.5"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showPreview ? "Hide Preview" : "Preview Email"}
                </button>
                <button
                  type="button"
                  onClick={handleCopyFormattedEmail}
                  className="btn-secondary w-full sm:w-auto text-xs py-2.5"
                  title="Copies formatted HTML with Nirmaan logo and clickable Instagram links for pasting into Gmail"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedEmailHtml
                    ? "Copied Logo + Links!"
                    : "Copy Email (Logo + Links)"}
                </button>
                <button
                  type="button"
                  onClick={handleCopyBcc}
                  className="btn-secondary w-full sm:w-auto text-xs py-2.5"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedBcc ? "Copied!" : "Copy BCC List"}
                </button>
                <button
                  type="button"
                  onClick={handleOpenGmail}
                  disabled={uniqueBccEmails.length === 0}
                  className="btn-primary w-full sm:w-auto px-5 py-2.5"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open in Gmail (BCC {uniqueBccEmails.length})
                </button>
                <button
                  type="button"
                  onClick={handleMarkPacketSent}
                  disabled={sendingBatch || uniqueBccEmails.length === 0}
                  className={`inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold border transition disabled:opacity-50 ${
                    gmailOpenedForFilter === messFilter
                      ? "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                      : "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  {sendingBatch ? (
                    <JogwSpinner size="xs" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {sendingBatch ? "Saving..." : "Mark Packet as Sent"}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-earth-600 bg-saffron-50/70 border border-saffron-200/80 rounded-lg px-3 py-2">
              <strong>Tip:</strong> Gmail opens with the recipients in{" "}
              <strong>BCC</strong> and an <strong>empty body</strong>. Paste
              your own email directly, or click{" "}
              <strong>Copy Email (Logo + Links)</strong> and press{" "}
              <strong>Ctrl+V</strong> inside Gmail.
            </p>

            {showPreview && (
              <div className="rounded-xl border border-earth-200 overflow-hidden bg-cream">
                <div className="flex items-center justify-between border-b border-earth-200 bg-earth-100/70 px-4 py-2 text-xs text-earth-700">
                  <span>
                    <strong>Subject:</strong> {filledSubject}
                  </span>
                  <span className="font-semibold text-terracotta-700">
                    {messFilter} Preview
                  </span>
                </div>
                <iframe
                  title={`Formatted Email Preview for ${messFilter}`}
                  srcDoc={`<!doctype html><html><head><meta charset="utf-8" /></head><body style="margin:0;padding:16px;background:#ffffff;">${previewHtml}</body></html>`}
                  sandbox="allow-popups allow-popups-to-escape-sandbox"
                  className="w-full h-[460px] sm:h-[560px] border-0 bg-white"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sent / Failed Packet History Log */}
      <div className="overflow-hidden rounded-2xl border border-earth-200 bg-white shadow-sm">
        <div className="border-b border-earth-200 bg-earth-100/50 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-earth-700">
          Sent Packets & Email History
        </div>

        {/* Mobile History Cards */}
        <div className="divide-y divide-earth-100 md:hidden">
          {logs.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-earth-600">
              No email packets sent yet.
            </p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-terracotta-700 break-all">
                      {log.batch_id || log.order_code}
                    </p>
                    <p className="text-[11px] font-semibold text-earth-800">
                      {log.mess_label || "—"} · {formatDateTime(log.sent_at)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      log.status === "sent"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
                <div className="text-earth-900 font-medium break-words">
                  {log.recipient_email}
                </div>
                {log.bcc_recipients && log.bcc_recipients.length > 0 && (
                  <p className="font-mono text-[11px] text-earth-600 break-all">
                    {log.bcc_recipients.join(", ")}
                  </p>
                )}
                {log.error_message && (
                  <p className="text-[11px] text-red-600 break-words">
                    {log.error_message}
                  </p>
                )}
                {log.status === "failed" && (
                  <button
                    type="button"
                    disabled={resendingId === log.id}
                    onClick={() => resendEmail(log.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-terracotta-200 bg-terracotta-50 px-3 py-1.5 text-xs font-semibold text-terracotta-800 hover:bg-terracotta-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Resend
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop History Table */}
        <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-earth-200 bg-earth-100/70 text-xs font-semibold uppercase tracking-wider text-earth-700">
            <tr>
              <th className="px-4 py-3.5">Packet / Order</th>
              <th className="px-4 py-3.5">Stall</th>
              <th className="px-4 py-3.5">Recipients (BCC)</th>
              <th className="px-4 py-3.5">Time</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-earth-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-earth-600">
                  No email packets sent yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-terracotta-700 whitespace-nowrap">
                    {log.batch_id || log.order_code}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-earth-800">
                    {log.mess_label || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-earth-900">
                    {log.recipient_email}
                    {log.bcc_recipients && log.bcc_recipients.length > 0 && (
                      <p className="mt-0.5 text-[11px] font-mono text-earth-600 truncate max-w-xs">
                        {log.bcc_recipients.join(", ")}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-earth-600 whitespace-nowrap">
                    {formatDateTime(log.sent_at)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        log.status === "sent"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {log.status}
                    </span>
                    {log.error_message && (
                      <p className="mt-0.5 text-[11px] text-red-600">
                        {log.error_message}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {log.status === "failed" && (
                      <button
                        type="button"
                        disabled={resendingId === log.id}
                        onClick={() => resendEmail(log.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-terracotta-200 bg-terracotta-50 px-2.5 py-1.5 text-xs font-semibold text-terracotta-800 hover:bg-terracotta-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Resend
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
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
