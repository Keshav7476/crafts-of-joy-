import * as React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "link"
  | "secondary"
  | "dangerOutline"
  | "danger"
  | "success"
  | "ghost";

export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white shadow-accent hover:opacity-90 border border-transparent",
  link:
    "bg-transparent text-accent-text underline underline-offset-4 decoration-accent/60 hover:decoration-accent border border-transparent px-1 shadow-none min-h-0",
  secondary:
    "bg-soft text-ink border border-ink/15 hover:bg-blob/60",
  dangerOutline:
    "bg-paper text-danger border border-danger hover:bg-danger/10",
  danger:
    "bg-danger text-white border border-transparent hover:opacity-90",
  success:
    "bg-success text-white border border-transparent hover:opacity-90",
  ghost:
    "bg-transparent text-ink-2 border border-transparent hover:bg-soft hover:text-ink",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[38px] px-4 text-sm gap-1.5",
  md: "min-h-[48px] px-6 text-base gap-2",
  lg: "min-h-[52px] px-7 text-base gap-2",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return [
    "inline-flex items-center justify-center rounded-full font-bold whitespace-nowrap transition",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
    "active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50",
    variant === "link" ? "font-semibold text-base gap-1.5" : SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      className = "",
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={buttonClasses({ variant, size, className })}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon
        )}
        {children}
        {!loading && rightIcon}
      </button>
    );
  }
);
Button.displayName = "Button";
