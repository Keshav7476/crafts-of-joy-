import * as React from "react";
import { Panel } from "./Panel";

export interface ItemCardProps {
  illustration?: React.ReactNode;
  title: React.ReactNode;
  detail?: React.ReactNode;
  action?: React.ReactNode;
  meta?: React.ReactNode;
  selected?: boolean;
  muted?: boolean;
  className?: string;
}

export function ItemCard({
  illustration,
  title,
  detail,
  action,
  meta,
  selected = false,
  muted = false,
  className = "",
}: ItemCardProps) {
  return (
    <Panel
      padding="md"
      className={[
        "flex flex-col justify-between transition",
        selected ? "ring-2 ring-accent" : "",
        muted ? "opacity-65" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div>
        {illustration && (
          <div className="relative mb-4 flex h-24 w-24 items-center justify-center">
            <div
              className="art-blob-blur absolute inset-0 rounded-full bg-blob"
              aria-hidden="true"
            />
            <div className="relative z-10 text-accent-text">{illustration}</div>
          </div>
        )}
        <h3 className="font-display text-subheading font-semibold text-ink leading-snug">
          {title}
        </h3>
        {detail && (
          <p className="mt-1.5 text-small text-ink-2 leading-relaxed">
            {detail}
          </p>
        )}
      </div>

      {(meta || action) && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t hairline-divider pt-4">
          {meta && <div className="text-ink font-display text-subheading font-semibold tabular-nums">{meta}</div>}
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
    </Panel>
  );
}
