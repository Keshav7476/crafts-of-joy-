import React from "react";
import { X } from "lucide-react";
import { ArtBlob } from "./ArtPrimitives";
import { IconButton } from "./Button";

/**
 * Primary greeting-card sheet:
 * - Paper surface, rounded-3xl, deep soft shadow, max width 1120px
 * - Stretched paper fibre texture layer (10% multiply)
 * - 14px inset keyline (1px accent at 28% opacity, rounded-2xl)
 * - Optional centre vertical fold crease (homepage hero only, hidden under 860px)
 */
export function Card({
  fold = false,
  className = "",
  children,
}: {
  fold?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative mx-auto w-full max-w-card overflow-hidden rounded-3xl bg-paper shadow-card ${className}`}
    >
      {/* Stretched cotton paper fibre texture */}
      <div
        aria-hidden="true"
        className="paper-fibre-texture pointer-events-none absolute inset-0 z-0"
      />

      {/* 14px inset keyline border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3.5 z-10 rounded-2xl border border-accent-text/[0.28]"
      />

      {/* Homepage vertical card fold crease (hidden below 860px) */}
      {fold && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-4 left-1/2 z-10 hidden w-8 -translate-x-1/2 min-[860px]:block"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgb(var(--shadow-rgb) / 0.05) 45%, rgb(var(--paper-rgb) / 0.75) 50%, rgb(var(--shadow-rgb) / 0.04) 55%, transparent 100%)",
          }}
        />
      )}

      <div className="relative z-20">{children}</div>
    </div>
  );
}

/**
 * Secondary flat paper surface: rounded-3xl, soft shadow, NO borders, NO blur.
 */
export function Panel({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-3xl bg-paper shadow-panel ${className}`}>
      {children}
    </div>
  );
}

export interface NotePillItem {
  icon: React.ReactNode;
  text: string;
}

/**
 * Floating paper pill overlapping the bottom edge of a Card.
 * Holds up to 3 icon-and-text pairs with icons seated in soft-coloured discs.
 */
export function NotePill({
  items,
  className = "",
}: {
  items: NotePillItem[];
  className?: string;
}) {
  const sliced = items.slice(0, 3);
  return (
    <div
      className={`relative z-30 mx-auto -mt-6 w-fit max-w-full rounded-3xl sm:rounded-full bg-paper px-6 py-3 shadow-pill ${className}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        {sliced.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3 text-small sm:text-body text-ink"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-accent-text">
              {item.icon}
            </span>
            <span className="font-medium">{item.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Panel item card with circular blob, illustration/image, title, one detail line, and action.
 */
export function ItemCard({
  art,
  title,
  detail,
  meta,
  action,
  muted = false,
  className = "",
}: {
  art: React.ReactNode;
  title: string;
  detail: string;
  meta?: React.ReactNode;
  action: React.ReactNode;
  muted?: boolean;
  className?: string;
}) {
  return (
    <Panel
      className={`flex flex-col justify-between p-6 transition ${
        muted ? "opacity-65" : ""
      } ${className}`}
    >
      <div className="flex flex-col items-start gap-4">
        <div className="flex w-full items-start justify-between gap-3">
          <ArtBlob className="h-20 w-20 shrink-0">{art}</ArtBlob>
          {meta && <div className="shrink-0">{meta}</div>}
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-subheading font-semibold text-ink">
            {title}
          </h3>
          <p className="text-small text-ink-2 line-clamp-1">{detail}</p>
        </div>
      </div>
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-ink/[0.16] pt-4">
        {action}
      </div>
    </Panel>
  );
}

/**
 * Editorial list row: one idea per row separated by thin ink/16 dividers.
 * Supports italic Fraunces numeral or icon inside a soft disc.
 */
export function ListRow({
  numeral,
  icon,
  title,
  description,
  trailing,
  className = "",
}: {
  numeral?: string | number;
  icon?: React.ReactNode;
  title: string;
  description?: string;
  trailing?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex items-start gap-4 border-b border-ink/[0.16] py-4 last:border-b-0 ${className}`}
    >
      {numeral !== undefined ? (
        <span className="font-display text-subheading italic font-semibold text-accent-text shrink-0 w-6 text-center leading-tight">
          {numeral}
        </span>
      ) : icon ? (
        <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-accent-text">
          {icon}
        </span>
      ) : null}

      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-body font-semibold text-ink">{title}</p>
        {description && (
          <p className="text-small text-ink-2 leading-relaxed">{description}</p>
        )}
      </div>

      {trailing && <div className="shrink-0">{trailing}</div>}
    </div>
  );
}

/**
 * Solid paper Modal (no backdrop blur, rounded-3xl).
 */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <Panel
        className={`w-full ${maxWidth} max-h-[92vh] overflow-y-auto p-6 sm:p-8`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="space-y-4"
        >
          <div className="flex items-start justify-between gap-4 border-b border-ink/[0.16] pb-4">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-subheading font-semibold text-ink">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1 text-small text-ink-2">{subtitle}</p>
              )}
            </div>
            <IconButton aria-label="Close modal" onClick={onClose}>
              <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            </IconButton>
          </div>
          {children}
        </div>
      </Panel>
    </div>
  );
}
