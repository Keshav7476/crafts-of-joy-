import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

export type BadgeVariant =
  | "neutral"
  | "soft"
  | "success"
  | "danger"
  | "warning";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-ink/[0.08] text-ink",
  soft: "bg-soft text-ink",
  success: "bg-success text-white",
  danger: "bg-danger text-white",
  warning: "bg-warning text-warningInk",
};

export function Badge({
  variant = "soft",
  className = "",
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-small font-semibold ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export type AlertVariant = "info" | "success" | "warning" | "danger";

const ALERT_TONES: Record<AlertVariant, string> = {
  info: "border-l-4 border-l-accent text-ink",
  success: "border-l-4 border-l-success text-ink",
  warning: "border-l-4 border-l-warning text-ink",
  danger: "border-l-4 border-l-danger text-ink",
};

const ALERT_ICONS: Record<AlertVariant, React.ReactNode> = {
  info: (
    <Info className="h-5 w-5 shrink-0 stroke-[1.75] text-accent-text" aria-hidden="true" />
  ),
  success: (
    <CheckCircle2 className="h-5 w-5 shrink-0 stroke-[1.75] text-success-text" aria-hidden="true" />
  ),
  warning: (
    <AlertTriangle className="h-5 w-5 shrink-0 stroke-[1.75] text-ink" aria-hidden="true" />
  ),
  danger: (
    <AlertCircle className="h-5 w-5 shrink-0 stroke-[1.75] text-danger-text" aria-hidden="true" />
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
      className={`flex items-start gap-3 rounded-3xl bg-paper px-6 py-4 shadow-panel ${ALERT_TONES[variant]} ${className}`}
    >
      <div className="mt-1">{ALERT_ICONS[variant]}</div>
      <div className="min-w-0 flex-1 space-y-1">
        {title && (
          <p className="font-display text-subheading font-semibold text-ink">
            {title}
          </p>
        )}
        <div
          className={`text-small sm:text-body leading-relaxed ${
            variant === "danger" ? "text-danger-text" : "text-ink-2"
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
