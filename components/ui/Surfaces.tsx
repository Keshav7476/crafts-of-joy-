import React from "react";
import { X } from "lucide-react";
import { IconButton } from "./Button";

export function GlassPanel({
  tone = "default",
  className = "",
  children,
}: {
  tone?: "default" | "form";
  className?: string;
  children: React.ReactNode;
}) {
  const surface =
    tone === "form"
      ? "bg-cream/95 supports-[backdrop-filter]:bg-cream/90 supports-[backdrop-filter]:backdrop-blur-md"
      : "bg-cream/95 supports-[backdrop-filter]:bg-cream/70 supports-[backdrop-filter]:backdrop-blur-md";

  return (
    <div
      className={`rounded-3xl border border-white/60 shadow-glass ${surface} ${className}`}
    >
      {children}
    </div>
  );
}

export function SolidPanel({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-3xl border border-wood-200 bg-cream shadow-soft ${className}`}
    >
      {children}
    </div>
  );
}

export function ListRow({
  icon,
  title,
  description,
  trailing,
  className = "",
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  trailing?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex items-start gap-3.5 py-3.5 border-b border-wood-200/70 last:border-b-0 ${className}`}
    >
      {icon && (
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sakura-200/60 text-sakura-600">
          {icon}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-wood-900">{title}</p>
        {description && (
          <p className="mt-0.5 text-xs text-wood-700 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  surface = "glass",
  maxWidth = "max-w-md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  surface?: "glass" | "solid";
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  const Panel = surface === "solid" ? SolidPanel : GlassPanel;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-wood-900/40 p-4 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <Panel
        {...(surface === "glass" ? { tone: "form" as const } : {})}
        className={`w-full ${maxWidth} p-6 sm:p-7`}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-2xl text-wood-900">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-xs text-wood-700">{subtitle}</p>
            )}
          </div>
          <IconButton aria-label="Close modal" onClick={onClose}>
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        {children}
      </Panel>
    </div>
  );
}
