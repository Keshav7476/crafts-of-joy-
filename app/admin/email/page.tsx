"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  Package,
  RefreshCw,
  RotateCcw,
  Save,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { MESSES, formatDateTime, getMessFromHostel } from "@/lib/constants";
import { EmailLog, MessName, Order } from "@/lib/types";

function EmailContent() {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  const [messFilter, setMessFilter] = useState<MessName | "ALL">("ALL");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sendingBatch, setSendingBatch] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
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
      setSubject(data.template?.subject || "");
      setBody(data.template?.body || "");
      setSmtpConfigured(Boolean(data.smtpConfigured));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredOrders = useMemo(() => {
    if (messFilter === "ALL") return pendingOrders;
    return pendingOrders.filter(
      (o) =>
        (o.is_self_gift
          ? o.mess
          : getMessFromHostel(o.recipient_hostel, o.mess)) === messFilter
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
    const stallLabel =
      messFilter === "ALL" ? "A Mess / C Mess / D Mess" : messFilter;
    const filledSubject = subject.replaceAll("[Stall name]", stallLabel);
    const filledBody = body
      .replaceAll("[Stall name]", stallLabel)
      .replaceAll("[Order code]", "See your stall admin")
      .replaceAll("[Items]", "Handmade Craft of Joy gift")
      .replaceAll("[Recipient name]", "Friend")
      .replaceAll("[Recipient hostel]", "your hostel");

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
    const scopeLabel = messFilter === "ALL" ? "ALL stalls" : messFilter;
    const ok = confirm(
      `Confirm that you sent the Gmail BCC email to ${uniqueBccEmails.length} recipient(s) for ${scopeLabel}?\n\nThese ${filteredOrders.length} order(s) will be marked as emailed so any new orders go into the next packet.`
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

  async function saveTemplate(e: React.FormEvent) {
    e.preventDefault();
    setSavingTemplate(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/email", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, body }),
      });
      if (res.ok) {
        setMessage({ type: "ok", text: "Email template saved successfully." });
      }
    } finally {
      setSavingTemplate(false);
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
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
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
      <div className="rounded-2xl border-2 border-terracotta-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-terracotta-50 text-terracotta-600">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-earth-900">
                Current Unsent Packet
              </h2>
              <p className="text-xs text-earth-600">
                Confirmed (<strong>Placed</strong>) undelivered gifts not yet
                included in any sent email packet.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["ALL", ...MESSES] as const).map((m) => {
              const count =
                m === "ALL"
                  ? pendingOrders.length
                  : pendingOrders.filter(
                      (o) =>
                        (o.is_self_gift
                          ? o.mess
                          : getMessFromHostel(o.recipient_hostel, o.mess)) === m
                    ).length;
              const active = messFilter === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMessFilter(m)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition ${
                    active
                      ? "bg-terracotta-600 border-terracotta-600 text-white"
                      : "bg-cream border-earth-200 text-earth-700 hover:bg-earth-100"
                  }`}
                >
                  {m === "ALL" ? "All Stalls" : m} ({count})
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
                    className="rounded-full bg-white border border-earth-200 px-2.5 py-0.5 font-mono text-[11px] text-earth-800"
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
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyBcc}
                  className="btn-secondary text-xs py-2.5"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedBcc ? "Copied!" : "Copy BCC List"}
                </button>
                <button
                  type="button"
                  onClick={handleOpenGmail}
                  disabled={uniqueBccEmails.length === 0}
                  className="btn-primary px-5 py-2.5"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open in Gmail (BCC {uniqueBccEmails.length})
                </button>
                <button
                  type="button"
                  onClick={handleMarkPacketSent}
                  disabled={sendingBatch || uniqueBccEmails.length === 0}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold border transition disabled:opacity-50 ${
                    gmailOpenedForFilter === messFilter
                      ? "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                      : "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {sendingBatch ? "Saving..." : "Mark Packet as Sent"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Template Editor */}
      <form
        onSubmit={saveTemplate}
        className="rounded-2xl border border-earth-200 bg-white p-6 shadow-sm space-y-4"
      >
        <h2 className="font-display text-lg font-bold text-earth-900">
          Edit Anonymous Batch Email Template
        </h2>
        <p className="text-xs text-earth-600">
          Placeholder supported: <code>[Stall name]</code> (filled automatically
          with the selected stall). Because it&apos;s a BCC packet, keep the
          message general and never include any sender&apos;s name.
        </p>

        <div>
          <label className="mb-1 block text-xs font-semibold text-earth-700">
            Subject
          </label>
          <input
            type="text"
            className="input-field"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-earth-700">
            Body
          </label>
          <textarea
            rows={5}
            className="input-field font-sans"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
          />
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingTemplate} className="btn-primary">
            <Save className="h-4 w-4" />
            {savingTemplate ? "Saving..." : "Save Template"}
          </button>
        </div>
      </form>

      {/* Sent / Failed Packet History Log */}
      <div className="overflow-x-auto rounded-2xl border border-earth-200 bg-white shadow-sm">
        <div className="border-b border-earth-200 bg-earth-100/50 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-earth-700">
          Sent Packets & Email History
        </div>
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
  );
}

export default function AdminEmailPage() {
  return (
    <AdminShell>
      <EmailContent />
    </AdminShell>
  );
}
