import React from "react";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({
  label,
  error,
  hint,
  id,
  className = "",
  ...props
}: InputProps) {
  const inputId =
    id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, "-") : undefined);

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-2 block text-small font-semibold text-ink"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full min-h-[48px] rounded-xl border bg-paper px-4 py-3 text-body text-ink placeholder:text-ink-2/60 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text/25 ${
          error
            ? "border-danger focus-visible:border-danger"
            : "border-ink/[0.22] focus-visible:border-accent-text"
        } read-only:bg-soft/60 read-only:text-ink-2 read-only:cursor-not-allowed ${className}`}
        {...props}
      />
      {error ? (
        <p className="mt-1 text-small font-semibold text-danger-text">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-small text-ink-2">{hint}</p>
      ) : null}
    </div>
  );
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export function Select({
  label,
  error,
  id,
  className = "",
  children,
  ...props
}: SelectProps) {
  const selectId =
    id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, "-") : undefined);

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-2 block text-small font-semibold text-ink"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full min-h-[48px] rounded-xl border bg-paper px-4 py-3 text-body text-ink transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text/25 ${
          error
            ? "border-danger focus-visible:border-danger"
            : "border-ink/[0.22] focus-visible:border-accent-text"
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p className="mt-1 text-small font-semibold text-danger-text">{error}</p>
      )}
    </div>
  );
}

export interface ToggleProps {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
  icon?: React.ReactNode;
  activeTone?: "success" | "accent";
}

export function Toggle({
  checked,
  onChange,
  disabled = false,
  label,
  icon,
  activeTone = "success",
}: ToggleProps) {
  const toneClasses = checked
    ? activeTone === "success"
      ? "bg-success text-white"
      : "bg-accent text-white"
    : "bg-danger text-white";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      disabled={disabled}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-small font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed disabled:opacity-50 ${toneClasses}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
