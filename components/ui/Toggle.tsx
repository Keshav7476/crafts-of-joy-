import * as React from "react";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  disabled?: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
  className?: string;
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  activeLabel,
  inactiveLabel,
  className = "",
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={[
        "inline-flex items-center gap-2.5 rounded-full text-sm font-semibold text-ink transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        className={[
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
          checked ? "bg-accent border-accent" : "bg-soft border-ink/20",
        ].join(" ")}
      >
        <span
          className={[
            "inline-block h-4 w-4 rounded-full transition-transform",
            checked ? "translate-x-5 bg-white" : "translate-x-1 bg-ink-2",
          ].join(" ")}
        />
      </span>
      {(label || activeLabel || inactiveLabel) && (
        <span className="text-sm font-medium text-ink">
          {label ?? (checked ? activeLabel : inactiveLabel)}
        </span>
      )}
    </button>
  );
}
