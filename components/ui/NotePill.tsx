import * as React from "react";

export interface NotePillItem {
  icon: React.ReactNode;
  label: React.ReactNode;
}

export interface NotePillProps {
  items: NotePillItem[];
  className?: string;
}

/**
 * Floating paper pill (stacked column on phones) overlapping the bottom edge
 * of a greeting Card. Holds up to three parallel icon-and-text items.
 */
export function NotePill({ items, className = "" }: NotePillProps) {
  const visible = items.slice(0, 3);
  return (
    <div
      className={[
        "mx-auto flex w-full max-w-3xl flex-col gap-3 rounded-3xl bg-paper px-6 py-4 shadow-pill sm:w-fit sm:flex-row sm:items-center sm:gap-8 sm:rounded-full sm:px-8 sm:py-3.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {visible.map((item, idx) => (
        <div key={idx} className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft text-accent-text"
            aria-hidden="true"
          >
            {item.icon}
          </span>
          <span className="text-small font-semibold text-ink leading-snug">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}
