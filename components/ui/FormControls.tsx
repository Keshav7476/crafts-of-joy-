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
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-xs font-medium text-wood-700"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-wood-900 placeholder:text-wood-700/50 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sakura-600/25 ${
          error
            ? "border-danger focus-visible:border-danger"
            : "border-wood-200 focus-visible:border-sakura-600"
        } read-only:bg-wood-100 read-only:text-wood-700 read-only:cursor-not-allowed ${className}`}
        {...props}
      />
      {error ? (
        <p className="mt-1 text-xs font-medium text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-wood-700">{hint}</p>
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
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-xs font-medium text-wood-700"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-wood-900 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sakura-600/25 ${
          error
            ? "border-danger focus-visible:border-danger"
            : "border-wood-200 focus-visible:border-sakura-600"
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}

export interface ToggleProps {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
  icon?: React.ReactNode;
  activeTone?: "success" | "sakura";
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
      ? "bg-success text-white border-success"
      : "bg-sakura-600 text-white border-sakura-600"
    : "bg-danger text-white border-danger";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sakura-600 focus-visible:ring-offset-2 focus-visible:ring-offset-cream disabled:opacity-50 ${toneClasses}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
