import React from "react";
import Link from "next/link";
import { Check, Gift, ShieldCheck } from "lucide-react";

export function Navbar({ showAdminLink = true }: { showAdminLink?: boolean }) {
  return (
    <header className="no-print w-full">
      <div className="mx-auto flex max-w-card items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-6">
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center gap-3 rounded-full pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper text-accent-text shadow-panel">
            <Gift className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
          </span>
          <span className="font-display text-subheading font-semibold tracking-tight text-ink">
            Crafts of Joy
          </span>
        </Link>

        {showAdminLink && (
          <Link
            href="/admin"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-paper px-4 py-2 text-small font-bold text-ink shadow-panel transition hover:bg-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
          >
            <ShieldCheck
              className="h-5 w-5 stroke-[1.75] text-accent-text"
              aria-hidden="true"
            />
            <span>Admin</span>
          </Link>
        )}
      </div>
    </header>
  );
}

export function Footer({
  children,
}: {
  children?: React.ReactNode;
}) {
  return (
    <footer className="no-print mt-auto w-full px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-card border-t border-ink/[0.16] pt-6 text-small text-ink-2">
        {children ?? (
          <p className="text-center">
            Crafts of Joy, BITS Pilani K.K. Birla Goa Campus
          </p>
        )}
      </div>
    </footer>
  );
}

export function Stepper({
  steps,
  currentStep,
}: {
  steps: string[];
  currentStep: number;
}) {
  return (
    <nav className="no-print mb-8" aria-label="Order progress">
      <div className="flex items-center justify-between">
        {steps.map((label, idx) => {
          const num = idx + 1;
          const isActive = currentStep === num;
          const isDone = currentStep > num;
          return (
            <div key={label} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-2">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-small font-bold transition ${
                    isDone
                      ? "bg-success text-white"
                      : isActive
                      ? "bg-accent text-white ring-4 ring-soft"
                      : "bg-paper text-ink-2 shadow-panel"
                  }`}
                >
                  {isDone ? (
                    <Check className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
                  ) : (
                    num
                  )}
                </div>
                <span
                  className={`hidden sm:block text-small ${
                    isActive ? "font-bold text-ink" : "font-medium text-ink-2"
                  }`}
                >
                  {label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={`mx-2 h-0.5 flex-1 sm:-mt-6 ${
                    currentStep > num ? "bg-success" : "bg-ink/[0.16]"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

export function Table({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`overflow-x-auto rounded-3xl bg-paper shadow-panel ${className}`}
    >
      <table className="w-full border-collapse text-left text-small sm:text-body">
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b border-ink/[0.16] bg-soft/60 text-small font-bold text-ink">
      {children}
    </thead>
  );
}

export function TableBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-ink/[0.16]">{children}</tbody>;
}

export function TableRow({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <tr className={`transition hover:bg-soft/30 ${className}`}>{children}</tr>
  );
}

export function TableHeaderCell({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <th className={`px-4 py-4 font-bold ${className}`}>{children}</th>;
}

export function TableCell({
  className = "",
  colSpan,
  children,
}: {
  className?: string;
  colSpan?: number;
  children: React.ReactNode;
}) {
  return (
    <td colSpan={colSpan} className={`px-4 py-4 ${className}`}>
      {children}
    </td>
  );
}
