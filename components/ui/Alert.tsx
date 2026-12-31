import * as React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

export type AlertVariant = "info" | "success" | "warning" | "danger";

const ALERT_STYLES: Record<AlertVariant, string> = {
  info: "bg-soft text-ink border-accent/25",
  success: "bg-success/12 text-ink border-success/35",
  warning: "bg-warning/35 text-ink border-warning",
  danger: "bg-danger/10 text-danger border-danger/35",
};

const ALERT_ICONS: Record<AlertVariant, React.ReactNode> = {
  info: <Info className="h-5 w-5 shrink-0 text-accent-text mt-0.5" aria-hidden="true" />,
  success: <CheckCircle2 className="h-5 w-5 shrink-0 text-success mt-0.5" aria-hidden="true" />,
  warning: <AlertTriangle className="h-5 w-5 shrink-0 text-ink mt-0.5" aria-hidden="true" />,
  danger: <AlertCircle className="h-5 w-5 shrink-0 text-danger mt-0.5" aria-hidden="true" />,
};

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
  hideIcon?: boolean;
}

export function Alert({
  variant = "info",
  title,
  hideIcon = false,
  className = "",
  children,
  ...props
}: AlertProps) {
  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={[
        "flex items-start gap-3 rounded-3xl border px-4 py-3 text-small leading-relaxed",
        ALERT_STYLES[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {!hideIcon && ALERT_ICONS[variant]}
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold text-ink">{title}</p>}
        <div className={title ? "mt-0.5 text-ink-2" : ""}>{children}</div>
      </div>
    </div>
  );
}
