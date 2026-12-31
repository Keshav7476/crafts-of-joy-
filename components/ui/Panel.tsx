import * as React from "react";

export interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
}

const PADDING_MAP = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-6 sm:p-8",
};

export function Panel({
  padding = "md",
  className = "",
  children,
  ...props
}: PanelProps) {
  return (
    <div
      className={["panel-surface", PADDING_MAP[padding], className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}
