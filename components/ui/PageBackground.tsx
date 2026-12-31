"use client";

import * as React from "react";

export type PageTheme = "rose" | "teal" | "lavender" | "moss";

export interface PageBackgroundProps {
  theme: PageTheme;
  className?: string;
  children: React.ReactNode;
}

export function PageBackground({
  theme,
  className = "",
  children,
}: PageBackgroundProps) {
  React.useEffect(() => {
    document.documentElement.dataset.page = theme;
  }, [theme]);

  return (
    <div
      data-page={theme}
      className={[
        "min-h-screen flex flex-col bg-desk text-ink overflow-x-clip transition-colors duration-300",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
