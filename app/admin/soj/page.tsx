"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Mic,
  Music,
  Printer,
  QrCode,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { JogwSpinner } from "@/components/JogwLoader";
import { formatDateTime } from "@/lib/constants";
import { Order, SojStatus } from "@/lib/types";

type FilterTab = "all" | "pending" | "approved" | "disapproved";
type AdminSojOrder = Order & {
  soj_photo_url?: string | null;
  soj_audio_url?: string | null;
};

function getSojUrl(): string {
  const envUrl = (process.env.NEXT_PUBLIC_APP_URL || "")
    .trim()
    .replace(/\/$/, "");
  if (envUrl && /^https:\/\//i.test(envUrl) && !envUrl.includes("localhost")) {
    return `${envUrl}/soj`;
  }
  if (
    typeof window !== "undefined" &&
    window.location.protocol === "https:" &&
    !window.location.hostname.includes("localhost")
  ) {
    return `${window.location.origin}/soj`;
  }
  return "https://crafts-of-joy.vercel.app/soj";
}

function getStatusBadge(status?: SojStatus) {
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-800">
        <CheckCircle2 className="h-3 w-3" />
        Approved
      </span>
    );
  }
  if (status === "disapproved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-red-700">
        <XCircle className="h-3 w-3" />
        Disapproved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-amber-800">
      Pending Review
    </span>
  );
}

function AdminSojContent() {
  const [sojOrders, setSojOrders] = useState<AdminSojOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [sojPublicUrl, setSojPublicUrl] = useState(
    "https://crafts-of-joy.vercel.app/soj"
  );
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [expandedPlayerId, setExpandedPlayerId] = useState<string | null>(null);

  const loadSoj = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/soj", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setSojOrders(data.sojOrders || []);
    } catch {
      setError("Could not load Scan of Joy submissions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSoj();
  }, [loadSoj]);

  useEffect(() => {
    const url = getSojUrl();
    setSojPublicUrl(url);
    QRCode.toDataURL(url, {
      width: 320,
      margin: 2,
      color: { dark: "#2c1e16", light: "#ffffff" },
    })
      .then((dataUrl) => setQrDataUrl(dataUrl))
      .catch(() => setQrDataUrl(""));
  }, []);

  const counts = useMemo(() => {
    const c = { all: sojOrders.length, pending: 0, approved: 0, disapproved: 0 };
    for (const o of sojOrders) {
      if (o.soj_status === "approved") c.approved += 1;
      else if (o.soj_status === "disapproved") c.disapproved += 1;
      else c.pending += 1;
    }
    return c;
  }, [sojOrders]);

  const filtered = useMemo(() => {
    if (filter === "all") return sojOrders;
    return sojOrders.filter((o) => {
      const st = o.soj_status || "pending";
      return st === filter;
    });
  }, [sojOrders, filter]);

  async function handleReview(
    orderId: string,
    decision: "approved" | "disapproved"
  ) {
    setBusyId(orderId);
    setError("");
    try {
      const res = await fetch("/api/admin/soj", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, decision }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update Scan of Joy status.");
        return;
      }
      await loadSoj();
    } catch {
      setError("Network error while moderating Scan of Joy.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopyQrUrl() {
    try {
      await navigator.clipboard.writeText(sojPublicUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-earth-900">
            Scan of Joy (SoJ) Moderation
          </h1>
          <p className="text-sm text-earth-600">
            Approve or disapprove Spotify songs, photos, voice notes &amp;
            anonymous notes. Only <strong>Approved</strong> SoJs appear on{" "}
            <code className="rounded bg-earth-100 px-1.5 py-0.5 font-mono text-xs">
              /soj
            </code>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={loadSoj}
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

      {/* Printable / Downloadable SoJ QR Code Card */}
      <div className="rounded-2xl border border-earth-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-earth-200 bg-white p-1.5">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Scan of Joy QR Code"
                  className="h-full w-full object-contain"
                />
              ) : (
                <QrCode className="h-10 w-10 text-earth-600" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta-700">
                Gift Sticker QR Code
              </p>
              <h2 className="font-display text-lg font-bold text-earth-900">
                Scan to Unlock Your Scan of Joy
              </h2>
              <p className="mt-0.5 break-all font-mono text-xs text-earth-600">
                {sojPublicUrl}
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyQrUrl}
              className="btn-secondary text-xs py-2"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedUrl ? "Copied URL!" : "Copy Link"}
            </button>
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download="crafts-of-joy-soj-qr.png"
                className="btn-secondary text-xs py-2"
              >
                <Download className="h-3.5 w-3.5" />
                Download QR
              </a>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary text-xs py-2"
            >
              <Printer className="h-3.5 w-3.5" />
              Print QR
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="no-print rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="no-print grid grid-cols-2 gap-1.5 rounded-2xl border border-earth-200 bg-white p-2.5 shadow-sm sm:flex sm:w-fit sm:flex-wrap">
        {(
          [
            { key: "pending", label: "Pending" },
            { key: "approved", label: "Approved" },
            { key: "disapproved", label: "Disapproved" },
            { key: "all", label: "All SoJ" },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold border transition ${
                active
                  ? "bg-terracotta-600 border-terracotta-600 text-white shadow-sm"
                  : "bg-cream border-earth-200 text-earth-700 hover:bg-earth-100"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  active ? "bg-white/20 text-white" : "bg-white text-earth-700"
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* SoJ Submissions List */}
      <div className="no-print space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-earth-200 bg-white p-10 text-center shadow-sm">
            <Sparkles className="mx-auto mb-2.5 h-8 w-8 text-earth-600/50" />
            <p className="font-display text-lg font-bold text-earth-900">
              {sojOrders.length === 0
                ? "No Scan of Joy submissions yet"
                : `No ${filter === "all" ? "" : filter} Scan of Joy items`}
            </p>
            <p className="mt-1 text-xs text-earth-600">
              Confirmed orders where the buyer added a song, photo, voice note,
              or message will appear here.
            </p>
          </div>
        ) : (
          filtered.map((order) => {
            const itemsSummary = [
              ...order.items.map((i) => `${i.quantity}× ${i.name}`),
              "SoJ",
            ].join(", ");
            const isExpanded = expandedPlayerId === order.id;

            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-2xl border border-earth-200 bg-white p-4 sm:p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-terracotta-700">
                        {order.order_code}
                      </span>
                      <span className="rounded-full border border-earth-200 bg-cream px-2 py-0.5 text-[11px] font-semibold text-earth-800">
                        {order.mess}
                      </span>
                      {getStatusBadge(order.soj_status)}
                    </div>
                    <p className="mt-1 text-xs text-earth-600">
                      {formatDateTime(order.created_at)}
                    </p>
                  </div>

                  {order.soj_reviewed_by && (
                    <span className="text-[11px] text-earth-600">
                      Reviewed by <strong>{order.soj_reviewed_by}</strong>
                    </span>
                  )}
                </div>

                {/* Order Items Summary + People */}
                <div className="grid gap-3 text-xs sm:grid-cols-3 rounded-xl border border-earth-100 bg-cream/60 p-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-earth-600">
                      Order Summary
                    </p>
                    <p className="mt-0.5 font-semibold text-earth-900 break-words">
                      {itemsSummary}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-earth-600">
                      Recipient (Unlock Email)
                    </p>
                    <p className="mt-0.5 font-semibold text-earth-900 break-words">
                      {order.recipient_name} ({order.recipient_hostel})
                    </p>
                    <p className="font-mono text-[11px] text-earth-600 break-all">
                      {order.recipient_email}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-earth-600">
                      Sender (Hidden from Recipient)
                    </p>
                    <p className="mt-0.5 font-semibold text-earth-900 break-words">
                      {order.buyer_name}
                    </p>
                    <p className="font-mono text-[11px] text-earth-600 break-all">
                      {order.buyer_id}
                    </p>
                  </div>
                </div>

                {/* Dedicated Song */}
                {order.soj_spotify_track_id && (
                  <div className="rounded-xl border border-earth-200 bg-white p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        {order.soj_spotify_album_art ? (
                          <img
                            src={order.soj_spotify_album_art}
                            alt={order.soj_spotify_title || "Spotify track"}
                            className="h-10 w-10 shrink-0 rounded-lg object-cover border border-earth-200"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                            <Music className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-earth-900">
                            {order.soj_spotify_title}
                          </p>
                          <p className="truncate text-xs text-earth-600">
                            {order.soj_spotify_artist}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPlayerId(isExpanded ? null : order.id)
                          }
                          className="rounded-lg border border-earth-200 bg-cream px-2.5 py-1 text-xs font-semibold text-earth-800 hover:bg-earth-100"
                        >
                          {isExpanded ? "Hide Player" : "Preview Song"}
                        </button>
                        {order.soj_spotify_url && (
                          <a
                            href={order.soj_spotify_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            Spotify
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <iframe
                        title={`Admin preview: ${order.soj_spotify_title}`}
                        src={`https://open.spotify.com/embed/track/${order.soj_spotify_track_id}?utm_source=generator`}
                        width="100%"
                        height="80"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                        className="rounded-lg border-0"
                      />
                    )}
                  </div>
                )}

                {/* Attached Photo */}
                {(order.soj_photo_url || order.soj_photo_path) && (
                  <div className="rounded-xl border border-earth-200 bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-earth-600">
                        <ImageIcon className="h-3.5 w-3.5 text-terracotta-600" />
                        Attached Photo
                      </p>
                      {order.soj_photo_url && (
                        <a
                          href={order.soj_photo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-terracotta-700 hover:underline"
                        >
                          Open full size
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    {order.soj_photo_url ? (
                      <a
                        href={order.soj_photo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <img
                          src={order.soj_photo_url}
                          alt={`Scan of Joy photo for ${order.order_code}`}
                          className="max-h-64 w-full rounded-lg border border-earth-200 bg-cream/40 object-contain"
                        />
                      </a>
                    ) : (
                      <p className="text-xs text-amber-800">
                        Photo file is saved, but a preview link could not be
                        generated. Ensure the private <code>soj-media</code>{" "}
                        bucket exists in Supabase Storage.
                      </p>
                    )}
                  </div>
                )}

                {/* Attached Voice Message */}
                {(order.soj_audio_url || order.soj_audio_path) && (
                  <div className="rounded-xl border border-earth-200 bg-white p-3 space-y-2">
                    <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-earth-600">
                      <Mic className="h-3.5 w-3.5 text-terracotta-600" />
                      Voice Message
                    </p>
                    {order.soj_audio_url ? (
                      <audio
                        controls
                        preload="metadata"
                        src={order.soj_audio_url}
                        className="w-full h-10"
                      />
                    ) : (
                      <p className="text-xs text-amber-800">
                        Voice file is saved, but a playback link could not be
                        generated. Ensure the private <code>soj-media</code>{" "}
                        bucket exists in Supabase Storage.
                      </p>
                    )}
                  </div>
                )}

                {/* Anonymous Note */}
                <div className="rounded-xl border border-saffron-200 bg-saffron-50/50 p-3 text-sm text-earth-900">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-earth-600 mb-1">
                    Short Note
                  </p>
                  <p className="whitespace-pre-wrap break-words">
                    {order.soj_note ? `"${order.soj_note}"` : "No written note."}
                  </p>
                </div>

                {/* Approve / Disapprove Actions */}
                <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={
                      busyId === order.id || order.soj_status === "disapproved"
                    }
                    onClick={() => handleReview(order.id, "disapproved")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 transition disabled:opacity-40"
                  >
                    <XCircle className="h-4 w-4" />
                    Disapprove
                  </button>
                  <button
                    type="button"
                    disabled={
                      busyId === order.id || order.soj_status === "approved"
                    }
                    onClick={() => handleReview(order.id, "approved")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function AdminSojPage() {
  return (
    <AdminShell>
      <AdminSojContent />
    </AdminShell>
  );
}
