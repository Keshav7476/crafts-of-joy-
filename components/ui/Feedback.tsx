import React from "react";
import { AlertCircle, CheckCircle2, AlertTriangle, Info } from "lucide-react";

export type BadgeVariant =
  | "neutral"
  | "sakura"
  | "lavender"
  | "success"
  | "danger"
  | "warning";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-wood-100 text-wood-900 border border-wood-200",
  sakura: "bg-sakura-200/70 text-wood-900 border border-sakura-300",
  lavender: "bg-lavender-100 text-wood-900 border border-lavender-300",
  success: "bg-success text-white border border-success",
  danger: "bg-danger text-white border border-danger",
  warning: "bg-warning text-wood-900 border border-warning",
};

export function Badge({
  variant = "neutral",
  className = "",
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-medium ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export type AlertVariant = "info" | "success" | "warning" | "danger";

const ALERT_CLASSES: Record<AlertVariant, string> = {
  info: "bg-lavender-100/90 border-lavender-300 text-wood-900",
  success: "bg-success/10 border-success/40 text-wood-900",
  warning: "bg-warning/25 border-warning text-wood-900",
  danger: "bg-danger/10 border-danger/40 text-danger",
};

const ALERT_ICONS: Record<AlertVariant, React.ReactNode> = {
  info: <Info className="h-4 w-4 shrink-0 text-wood-700" aria-hidden="true" />,
  success: (
    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
  ),
  warning: (
    <AlertTriangle
      className="h-4 w-4 shrink-0 text-wood-900"
      aria-hidden="true"
    />
  ),
  danger: (
    <AlertCircle className="h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
  ),
};

export function Alert({
  variant = "info",
  title,
  className = "",
  children,
}: {
  variant?: AlertVariant;
  title?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${ALERT_CLASSES[variant]} ${className}`}
    >
      <div className="mt-0.5">{ALERT_ICONS[variant]}</div>
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium text-wood-900">{title}</p>}
        <div className="text-xs sm:text-sm leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
