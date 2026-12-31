import * as React from "react";

export type BadgeVariant =
  | "neutral"
  | "accent"
  | "soft"
  | "success"
  | "successSoft"
  | "danger"
  | "dangerSoft"
  | "warning";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-soft text-ink",
  accent: "bg-accent text-white",
  soft: "bg-blob/60 text-ink",
  success: "bg-success text-white",
  successSoft: "bg-success/15 text-success",
  danger: "bg-danger text-white",
  dangerSoft: "bg-danger/15 text-danger",
  warning: "bg-warning text-ink",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

export function Badge({
  variant = "neutral",
  icon,
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-small font-semibold leading-none whitespace-nowrap",
        BADGE_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {icon}
      {children}
    </span>
  );
}
