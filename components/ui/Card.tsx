import * as React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Shows the soft vertical greeting-card fold crease (desktop >= 860px only). */
  fold?: boolean;
  /** Hides the inset 14px keyline (rare; e.g. compact print wrapper). */
  hideKeyline?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const PADDING_MAP = {
  none: "",
  sm: "p-6",
  md: "p-6 sm:p-8",
  lg: "p-6 sm:p-10 lg:p-12",
};

export function Card({
  fold = false,
  hideKeyline = false,
  padding = "lg",
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        "card-surface mx-auto w-full max-w-card",
        PADDING_MAP[padding],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {!hideKeyline && <div className="card-keyline no-print" aria-hidden="true" />}
      {fold && (
        <div
          className="card-fold card-fold-hidden-mobile no-print"
          aria-hidden="true"
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
