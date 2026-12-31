"use client";

import * as React from "react";
import { X } from "lucide-react";
import { IconButton } from "./IconButton";
import { Panel } from "./Panel";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl";
  leading?: React.ReactNode;
  align?: "center" | "top";
  className?: string;
  children: React.ReactNode;
}

const MAX_WIDTH_MAP = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "md",
  leading,
  align = "center",
  className = "",
  children,
}: ModalProps) {
  const titleId = React.useId();

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={[
        "no-print fixed inset-0 z-50 flex justify-center overflow-y-auto bg-ink/45 p-4 sm:p-6",
        align === "top" ? "items-start" : "items-center",
      ].join(" ")}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      onClick={onClose}
    >
      <div
        className={`my-auto w-full ${MAX_WIDTH_MAP[maxWidth]}`}
        onClick={(e) => e.stopPropagation()}
      >
        <Panel padding="lg" className={`max-h-[92vh] overflow-y-auto shadow-card ${className}`}>
          {(title || leading) && (
            <div className="mb-6 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                {leading}
                <div className="min-w-0">
                  {title && (
                    <h3
                      id={titleId}
                      className="font-display text-2xl font-semibold leading-tight text-ink"
                    >
                      {title}
                    </h3>
                  )}
                  {subtitle && (
                    <p className="mt-1 text-small text-ink-2 leading-relaxed">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              <IconButton label="Close dialog" variant="ghost" size="sm" onClick={onClose}>
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>
          )}
          {children}
        </Panel>
      </div>
    </div>
  );
}
