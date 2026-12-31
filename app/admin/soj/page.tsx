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
import {
  Alert,
  Badge,
  Button,
  Card,
  Panel,
  buttonClasses,
} from "@/components/ui";
import { AdminShell } from "@/components/AdminShell";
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
      <Badge variant="success" icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}>
        Approved
      </Badge>
    );
  }
  if (status === "disapproved") {
    return (
      <Badge variant="danger" icon={<XCircle className="h-3.5 w-3.5" aria-hidden="true" />}>
        Disapproved
      </Badge>
    );
  }
  return <Badge variant="warning">Pending review</Badge>;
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
      setError("Could not load Scan of Joy submissions. Refresh and try again.");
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
      color: { dark: "#153A3A", light: "#FFFFFF" },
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
    return sojOrders.filter((o) => (o.soj_status || "pending") === filter);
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
        setError(data.error || "Could not update Scan of Joy status. Try again.");
        return;
      }
      await loadSoj();
    } catch {
      setError("Network error while moderating Scan of Joy. Try again.");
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
    <Card padding="lg" className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-heading font-semibold text-ink">
            Scan of Joy moderation
          </h1>
          <p className="mt-1 text-body text-ink-2">
            Approve or disapprove Spotify songs, photos, voice notes, and
            anonymous notes. Only approved items appear on /soj.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={loadSoj}
          disabled={loading}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          Refresh
        </Button>
      </div>

      {/* Printable QR code card */}
      <Panel padding="md" className="bg-soft/45 shadow-none flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Scan of Joy QR code"
                className="h-full w-full object-contain"
              />
            ) : (
              <QrCode className="h-10 w-10 text-ink-2" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-subheading font-semibold text-ink">
              Gift sticker QR code
            </h2>
            <p className="mt-1 break-all text-small text-ink-2">
              {sojPublicUrl}
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopyQrUrl}
            leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
          >
            {copiedUrl ? "Copied" : "Copy link"}
          </Button>
          {qrDataUrl && (
            <a
              href={qrDataUrl}
              download="crafts-of-joy-soj-qr.png"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download QR
            </a>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={() => window.print()}
            leftIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
          >
            Print QR
          </Button>
        </div>
      </Panel>

      {error && (
        <Alert variant="danger" className="no-print">
          {error}
        </Alert>
      )}

      {/* Filter Tabs */}
      <div className="no-print grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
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
              className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full px-4 text-small font-bold transition ${
                active
                  ? "bg-accent text-white shadow-accent"
                  : "bg-soft text-ink hover:bg-blob/60"
              }`}
            >
              <span>{tab.label}</span>
              <span className="tabular-nums">{counts[tab.key]}</span>
            </button>
          );
        })}
      </div>

      {/* Submissions */}
      <div className="no-print space-y-5">
        {filtered.length === 0 ? (
          <Panel padding="lg" className="text-center bg-soft/35 shadow-none space-y-2">
            <Sparkles className="mx-auto h-8 w-8 text-accent-text" aria-hidden="true" />
            <p className="font-display text-2xl font-semibold text-ink">
              {sojOrders.length === 0
                ? "No Scan of Joy submissions yet"
                : `No ${filter === "all" ? "" : filter} Scan of Joy items`}
            </p>
            <p className="text-small text-ink-2">
              Confirmed orders with a song, photo, voice note, or message appear here.
            </p>
          </Panel>
        ) : (
          filtered.map((order) => {
            const itemsSummary = [
              ...order.items.map((i) => `${i.quantity}x ${i.name}`),
              "SoJ",
            ].join(", ");
            const isExpanded = expandedPlayerId === order.id;

            return (
              <Panel key={order.id} padding="md" className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-small font-bold text-accent-text">
                        {order.order_code}
                      </span>
                      <Badge variant="neutral">{order.mess}</Badge>
                      {getStatusBadge(order.soj_status)}
                    </div>
                    <p className="mt-1 text-small text-ink-2">
                      {formatDateTime(order.created_at)}
                    </p>
                  </div>
                  {order.soj_reviewed_by && (
                    <span className="text-small text-ink-2">
                      Reviewed by <strong className="text-ink">{order.soj_reviewed_by}</strong>
                    </span>
                  )}
                </div>

                <div className="grid gap-3 text-small sm:grid-cols-3 rounded-2xl bg-soft/45 p-4">
                  <div>
                    <p className="font-bold text-ink-2">Order summary</p>
                    <p className="mt-0.5 font-semibold text-ink break-words">
                      {itemsSummary}
                    </p>
                  </div>
                  <div>
                    <p className="font-bold text-ink-2">Recipient</p>
                    <p className="mt-0.5 font-semibold text-ink break-words">
                      {order.recipient_name} ({order.recipient_hostel})
                    </p>
                    <p className="text-ink-2 break-all">{order.recipient_email}</p>
                  </div>
                  <div>
                    <p className="font-bold text-ink-2">Sender (hidden)</p>
                    <p className="mt-0.5 font-semibold text-ink break-words">
                      {order.buyer_name}
                    </p>
                    <p className="text-ink-2 break-all">{order.buyer_id}</p>
                  </div>
                </div>

                {order.soj_spotify_track_id && (
                  <div className="rounded-2xl bg-soft/35 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        {order.soj_spotify_album_art ? (
                          <img
                            src={order.soj_spotify_album_art}
                            alt={order.soj_spotify_title || "Spotify track"}
                            className="h-11 w-11 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft text-accent-text">
                            <Music className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-base font-bold text-ink">
                            {order.soj_spotify_title}
                          </p>
                          <p className="truncate text-small text-ink-2">
                            {order.soj_spotify_artist}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setExpandedPlayerId(isExpanded ? null : order.id)}
                        >
                          {isExpanded ? "Hide player" : "Preview song"}
                        </Button>
                        {order.soj_spotify_url && (
                          <a
                            href={order.soj_spotify_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonClasses({ variant: "link" })}
                          >
                            Spotify
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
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
                        className="rounded-xl border-0"
                      />
                    )}
                  </div>
                )}

                {(order.soj_photo_url || order.soj_photo_path) && (
                  <div className="rounded-2xl bg-soft/35 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 text-small font-bold text-ink">
                        <ImageIcon className="h-4 w-4 text-accent-text" aria-hidden="true" />
                        Attached photo
                      </p>
                      {order.soj_photo_url && (
                        <a
                          href={order.soj_photo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={buttonClasses({ variant: "link" })}
                        >
                          Open full size
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    {order.soj_photo_url ? (
                      <a href={order.soj_photo_url} target="_blank" rel="noopener noreferrer" className="block">
                        <img
                          src={order.soj_photo_url}
                          alt={`Scan of Joy photo for ${order.order_code}`}
                          className="max-h-64 w-full rounded-xl bg-white object-contain"
                        />
                      </a>
                    ) : (
                      <Alert variant="warning">
                        Photo file is saved, but a preview link could not be generated. Confirm the private soj-media bucket exists in Supabase Storage.
                      </Alert>
                    )}
                  </div>
                )}

                {(order.soj_audio_url || order.soj_audio_path) && (
                  <div className="rounded-2xl bg-soft/35 p-4 space-y-2">
                    <p className="inline-flex items-center gap-1.5 text-small font-bold text-ink">
                      <Mic className="h-4 w-4 text-accent-text" aria-hidden="true" />
                      Voice message
                    </p>
                    {order.soj_audio_url ? (
                      <audio controls preload="metadata" src={order.soj_audio_url} className="w-full h-10" />
                    ) : (
                      <Alert variant="warning">
                        Voice file is saved, but a playback link could not be generated. Confirm the private soj-media bucket exists in Supabase Storage.
                      </Alert>
                    )}
                  </div>
                )}

                <div className="border-t hairline-divider pt-3 text-body text-ink">
                  <p className="text-small font-bold text-ink-2 mb-1">Short note</p>
                  <p className="whitespace-pre-wrap break-words">
                    {order.soj_note ? `"${order.soj_note}"` : "No written note."}
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <Button
                    variant="dangerOutline"
                    size="sm"
                    disabled={busyId === order.id || order.soj_status === "disapproved"}
                    onClick={() => handleReview(order.id, "disapproved")}
                    leftIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
                  >
                    Disapprove
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={busyId === order.id || order.soj_status === "approved"}
                    onClick={() => handleReview(order.id, "approved")}
                    leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                  >
                    Approve
                  </Button>
                </div>
              </Panel>
            );
          })
        )}
      </div>
    </Card>
  );
}

export default function AdminSojPage() {
  return (
    <AdminShell>
      <AdminSojContent />
    </AdminShell>
  );
}
