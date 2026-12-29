import React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "quiet"
  | "dangerOutline"
  | "danger";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "min-h-[48px] rounded-full bg-accent px-6 py-3 text-base font-bold text-white shadow-accent hover:opacity-95 focus-visible:ring-accent-text",
  secondary:
    "min-h-[48px] rounded-full px-2 py-2 text-base font-bold text-accent-text underline decoration-accent-text/60 underline-offset-4 hover:decoration-accent-text focus-visible:ring-accent-text",
  quiet:
    "min-h-[48px] rounded-full bg-soft px-6 py-3 text-base font-bold text-ink hover:bg-blob focus-visible:ring-accent-text",
  dangerOutline:
    "min-h-[48px] rounded-full border border-danger bg-paper px-6 py-3 text-base font-bold text-danger-text hover:bg-danger/10 focus-visible:ring-danger",
  danger:
    "min-h-[48px] rounded-full bg-danger px-6 py-3 text-base font-bold text-white shadow-panel hover:opacity-95 focus-visible:ring-danger",
};

export function Button({
  variant = "primary",
  loading = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 transition active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {loading && (
        <Loader2 className="h-5 w-5 animate-spin stroke-[1.75]" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  variant?: "soft" | "accent" | "dangerOutline";
}

const ICON_VARIANT_CLASSES: Record<
  NonNullable<IconButtonProps["variant"]>,
  string
> = {
  soft: "bg-soft text-ink hover:bg-blob focus-visible:ring-accent-text",
  accent: "bg-accent text-white shadow-accent hover:opacity-95 focus-visible:ring-accent-text",
  dangerOutline:
    "border border-danger bg-paper text-danger-text hover:bg-danger/10 focus-visible:ring-danger",
};

export function IconButton({
  variant = "soft",
  className = "",
  type = "button",
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex h-12 w-12 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed disabled:opacity-50 ${ICON_VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
