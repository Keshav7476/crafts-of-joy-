import React from "react";
import { Check } from "lucide-react";
import { SakuraBranch, FestivePattern, DriftingPetals } from "../artwork";

export function Table({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`overflow-x-auto rounded-3xl border border-wood-200 bg-white shadow-soft ${className}`}>
      <table className="w-full text-left text-sm border-collapse">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b border-wood-200 bg-wood-100 text-xs font-semibold uppercase tracking-wider text-wood-700">
      {children}
    </thead>
  );
}

export function TableBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-wood-200/70">{children}</tbody>;
}

export function TableRow({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <tr className={`hover:bg-cream/80 transition ${className}`}>{children}</tr>;
}

export function TableHeaderCell({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <th className={`px-4 py-3.5 ${className}`}>{children}</th>;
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
    <td colSpan={colSpan} className={`px-4 py-3 ${className}`}>
      {children}
    </td>
  );
}

export function Footer() {
  return (
    <footer className="no-print border-t border-wood-200/80 bg-cream/90 py-6 text-center text-xs text-wood-700">
      Crafts of Joy · Handmade by SHG Women · BITS Pilani K.K. Birla Goa Campus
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
    <div className="no-print mb-8" aria-label="Order progress">
      <div className="flex items-center justify-between">
        {steps.map((label, idx) => {
          const num = idx + 1;
          const isActive = currentStep === num;
          const isDone = currentStep > num;
          return (
            <div key={label} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition ${
                    isDone
                      ? "bg-success text-white"
                      : isActive
                      ? "bg-sakura-600 text-white ring-4 ring-sakura-200"
                      : "bg-wood-100 text-wood-700 border border-wood-200"
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" aria-hidden="true" /> : num}
                </div>
                <span
                  className={`text-[11px] ${
                    isActive
                      ? "font-semibold text-sakura-600"
                      : "font-medium text-wood-700"
                  }`}
                >
                  {label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={`mx-1.5 sm:mx-2 h-0.5 flex-1 -mt-5 ${
                    currentStep > num ? "bg-success" : "bg-wood-200"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PageBackground({
  variant = "plain",
  children,
}: {
  variant?: "sakura" | "festive" | "plain";
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen flex flex-col bg-cream text-wood-900 overflow-x-hidden">
      {variant === "sakura" && (
        <>
          <DriftingPetals />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-0 flex justify-end overflow-hidden"
          >
            <SakuraBranch className="w-[460px] sm:w-[640px] opacity-80 -mr-12 -mt-6" />
          </div>
        </>
      )}
      {variant === "festive" && (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <FestivePattern className="h-full w-full" />
        </div>
      )}
      <div className="relative z-10 flex flex-1 flex-col">{children}</div>
    </div>
  );
}
