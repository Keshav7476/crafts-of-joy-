import React from "react";

export type PageTheme = "rose" | "teal" | "lavender" | "moss";

export function PageBackground({
  theme = "rose",
  colorMode,
  className = "",
  children,
}: {
  theme?: PageTheme;
  colorMode?: "light" | "dark";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-page={theme}
      {...(colorMode ? { "data-color-mode": colorMode } : {})}
      className={`min-h-screen flex flex-col bg-desk text-ink overflow-x-clip ${className}`}
    >
      {children}
    </div>
  );
}

export function ArtBlob({
  className = "h-32 w-32",
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      aria-hidden={children ? undefined : true}
      className={`relative inline-flex items-center justify-center ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full bg-blob blur-[10px]"
      />
      {children && <div className="relative z-10">{children}</div>}
    </div>
  );
}
