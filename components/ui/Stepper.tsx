import * as React from "react";
import { Check } from "lucide-react";

export interface StepperProps {
  steps: string[];
  currentStep: number; // 1-indexed
  className?: string;
}

export function Stepper({ steps, currentStep, className = "" }: StepperProps) {
  return (
    <nav aria-label="Order progress" className={className}>
      <ol className="flex items-center justify-between">
        {steps.map((label, idx) => {
          const num = idx + 1;
          const isActive = currentStep === num;
          const isDone = currentStep > num;

          return (
            <li
              key={label}
              aria-current={isActive ? "step" : undefined}
              className="flex flex-1 items-center last:flex-none"
            >
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={[
                    "flex h-9 w-9 items-center justify-center rounded-full text-small font-bold transition",
                    isDone
                      ? "bg-success text-white"
                      : isActive
                      ? "bg-accent text-white shadow-accent"
                      : "bg-paper text-ink-2 shadow-panel",
                  ].join(" ")}
                >
                  {isDone ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    num
                  )}
                </div>
                <span
                  className={[
                    "text-small leading-tight whitespace-nowrap hidden sm:block",
                    isActive ? "text-accent-text font-bold" : isDone ? "text-ink font-semibold" : "text-ink-2",
                  ].join(" ")}
                >
                  {label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={[
                    "mx-1.5 sm:mx-3 h-0.5 flex-1 sm:-mt-6 rounded-full transition-colors",
                    currentStep > num ? "bg-success" : "bg-ink/15",
                  ].join(" ")}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
