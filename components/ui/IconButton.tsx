import * as React from "react";

export type IconButtonVariant = "secondary" | "primary" | "ghost" | "dangerOutline";
export type IconButtonSize = "sm" | "md";

const VARIANT_MAP: Record<IconButtonVariant, string> = {
  secondary: "bg-soft text-ink hover:bg-blob/70 border border-transparent",
  primary: "bg-accent text-white shadow-accent hover:opacity-90 border border-transparent",
  ghost: "bg-transparent text-ink-2 hover:bg-soft hover:text-ink border border-transparent",
  dangerOutline: "bg-paper text-danger border border-danger hover:bg-danger/10",
};

const SIZE_MAP: Record<IconButtonSize, string> = {
  sm: "h-9 w-9",
  md: "h-11 w-11",
};

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      label,
      variant = "secondary",
      size = "md",
      className = "",
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={[
          "inline-flex shrink-0 items-center justify-center rounded-full transition",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
          "disabled:cursor-not-allowed disabled:opacity-50",
          VARIANT_MAP[variant],
          SIZE_MAP[size],
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {children}
      </button>
    );
  }
);
IconButton.displayName = "IconButton";
