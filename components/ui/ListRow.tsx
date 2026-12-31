import * as React from "react";

export interface ListRowProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  numeral?: string | number;
  icon?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  trailing?: React.ReactNode;
}

export function ListRow({
  numeral,
  icon,
  title,
  description,
  trailing,
  className = "",
  children,
  ...props
}: ListRowProps) {
  return (
    <div
      className={[
        "flex items-start gap-4 border-b hairline-divider py-4 last:border-b-0",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {numeral !== undefined ? (
        <span
          className="w-7 shrink-0 font-display text-2xl italic font-medium leading-none text-accent-text tabular-nums"
          aria-hidden="true"
        >
          {numeral}
        </span>
      ) : icon ? (
        <span
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-accent-text"
          aria-hidden="true"
        >
          {icon}
        </span>
      ) : null}

      <div className="min-w-0 flex-1">
        {title && (
          <div className="text-base font-bold text-ink leading-snug">
            {title}
          </div>
        )}
        {description && (
          <div className="mt-1 text-small text-ink-2 leading-relaxed">
            {description}
          </div>
        )}
        {children}
      </div>

      {trailing && <div className="shrink-0 self-center">{trailing}</div>}
    </div>
  );
}
