import React from "react";
import { ArtBlob } from "@/components/ui/ArtPrimitives";

/**
 * Homepage botanical bouquet illustration:
 * - Circular blurred theme blob behind the cluster
 * - 5 blossoms on thin stems (2 blurred in back at 5px, 3 sharp in front)
 * - 3 subtle four-point sparkles
 * - 3 slow drifting petals (disabled under prefers-reduced-motion)
 * Uses CSS theme variables so every colour adapts automatically.
 */
export function BouquetArt({ className = "" }: { className?: string }) {
  const backBlossoms = [
    { cx: 120, cy: 130, scale: 0.9, fill: "rgb(var(--soft-rgb))" },
    { cx: 248, cy: 112, scale: 0.85, fill: "rgb(var(--blob-rgb))" },
  ];

  const frontBlossoms = [
    { cx: 184, cy: 96, scale: 1.05, fill: "rgb(var(--soft-rgb))" },
    { cx: 146, cy: 186, scale: 0.92, fill: "rgb(var(--paper-rgb))" },
    { cx: 226, cy: 174, scale: 0.95, fill: "rgb(var(--soft-rgb))" },
  ];

  const sparkles = [
    { cx: 88, cy: 84, size: 8 },
    { cx: 280, cy: 86, size: 7 },
    { cx: 274, cy: 214, size: 9 },
  ];

  const petals = [
    { left: "16%", top: "14%", delay: "0s" },
    { left: "72%", top: "10%", delay: "4s" },
    { left: "58%", top: "24%", delay: "7.5s" },
  ];

  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center select-none pointer-events-none ${className}`}
    >
      <ArtBlob className="h-56 w-56 sm:h-72 sm:w-72" />

      {/* 3 slow drifting petals scoped strictly to the homepage artwork */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {petals.map((p, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            className="animate-petal-drift absolute h-4 w-4 opacity-70"
            style={{ left: p.left, top: p.top, animationDelay: p.delay }}
          >
            <path
              d="M12 3C16 7 18 11.5 16 16C13.8 19.5 10.2 19.5 8 16C6 11.5 8 7 12 3Z"
              fill={idx % 2 === 0 ? "rgb(var(--blob-rgb))" : "rgb(var(--soft-rgb))"}
            />
          </svg>
        ))}
      </div>

      <svg
        viewBox="0 0 360 320"
        fill="none"
        className="relative z-10 w-full max-w-[340px]"
      >
        <defs>
          <filter
            id="blossom-back-blur"
            x="-30%"
            y="-30%"
            width="160%"
            height="160%"
          >
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        {/* Thin bouquet stems gathered softly toward base */}
        <g
          stroke="rgb(var(--ink-rgb) / 0.45)"
          strokeWidth="1.75"
          strokeLinecap="round"
        >
          <path d="M184 96 C182 162, 180 218, 178 278" />
          <path d="M120 130 C142 184, 160 228, 176 278" />
          <path d="M248 112 C222 170, 200 222, 180 278" />
          <path d="M146 186 C158 220, 168 248, 177 278" />
          <path d="M226 174 C208 214, 194 244, 179 278" />
        </g>

        {/* Subtle ribbon tie around stems */}
        <path
          d="M164 244 Q178 250 192 244"
          stroke="rgb(var(--accent-text-rgb) / 0.75)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* 2 blurred back blossoms (depth) */}
        <g filter="url(#blossom-back-blur)" opacity="0.85">
          {backBlossoms.map((b, idx) => (
            <g
              key={idx}
              transform={`translate(${b.cx} ${b.cy}) scale(${b.scale})`}
            >
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-17"
                  rx="11"
                  ry="16"
                  fill={b.fill}
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle
                cx="0"
                cy="0"
                r="6"
                fill="rgb(var(--accent-text-rgb) / 0.65)"
              />
            </g>
          ))}
        </g>

        {/* 3 crisp front blossoms */}
        {frontBlossoms.map((b, idx) => (
          <g
            key={idx}
            transform={`translate(${b.cx} ${b.cy}) scale(${b.scale})`}
          >
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-17"
                rx="11"
                ry="16"
                fill={b.fill}
                stroke="rgb(var(--accent-text-rgb) / 0.35)"
                strokeWidth="1.25"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="6" fill="rgb(var(--accent-text-rgb))" />
            <circle cx="0" cy="0" r="2.5" fill="#F4C95D" />
          </g>
        ))}

        {/* 3 subtle four-point sparkles */}
        {sparkles.map((s, idx) => (
          <path
            key={idx}
            d={`M${s.cx} ${s.cy - s.size} Q${s.cx} ${s.cy} ${s.cx + s.size} ${s.cy} Q${s.cx} ${s.cy} ${s.cx} ${s.cy + s.size} Q${s.cx} ${s.cy} ${s.cx - s.size} ${s.cy} Q${s.cx} ${s.cy} ${s.cx} ${s.cy - s.size} Z`}
            fill={idx === 1 ? "#F4C95D" : "rgb(var(--accent-text-rgb) / 0.72)"}
          />
        ))}
      </svg>
    </div>
  );
}

/**
 * Small theme-adaptive balloons on strings for gifting celebration steps.
 */
export function BalloonsArt({ className = "h-20 w-32" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 96"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <g transform="translate(36 28)">
        <ellipse
          cx="0"
          cy="0"
          rx="16"
          ry="20"
          fill="rgb(var(--soft-rgb))"
          stroke="rgb(var(--accent-text-rgb) / 0.45)"
          strokeWidth="1.5"
        />
        <path
          d="M0 20 C-5 34, 4 46, -2 62"
          stroke="rgb(var(--ink-rgb) / 0.4)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(72 22)">
        <ellipse
          cx="0"
          cy="0"
          rx="18"
          ry="22"
          fill="rgb(var(--blob-rgb))"
          stroke="rgb(var(--accent-text-rgb) / 0.55)"
          strokeWidth="1.5"
        />
        <path
          d="M0 22 C4 36, -4 50, 2 68"
          stroke="rgb(var(--ink-rgb) / 0.4)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(106 32)">
        <ellipse
          cx="0"
          cy="0"
          rx="14"
          ry="18"
          fill="rgb(var(--soft-rgb))"
          stroke="rgb(var(--accent-text-rgb) / 0.4)"
          strokeWidth="1.5"
        />
        <path
          d="M0 18 C-4 32, 3 44, -1 58"
          stroke="rgb(var(--ink-rgb) / 0.4)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/**
 * Small theme-adaptive wrapped gift illustration for ItemCard / thank-you states.
 */
export function GiftBoxArt({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <rect
        x="10"
        y="22"
        width="36"
        height="24"
        rx="5"
        fill="rgb(var(--soft-rgb))"
        stroke="rgb(var(--accent-text-rgb))"
        strokeWidth="1.75"
      />
      <rect
        x="8"
        y="16"
        width="40"
        height="8"
        rx="3"
        fill="rgb(var(--paper-rgb))"
        stroke="rgb(var(--accent-text-rgb))"
        strokeWidth="1.75"
      />
      <path
        d="M28 16V46"
        stroke="rgb(var(--accent-text-rgb))"
        strokeWidth="1.75"
      />
      <path
        d="M28 16C24 9 16 9 16 13C16 16 23 16 28 16ZM28 16C32 9 40 9 40 13C40 16 33 16 28 16Z"
        fill="rgb(var(--blob-rgb))"
        stroke="rgb(var(--accent-text-rgb))"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Small theme-adaptive ribbon bow illustration for gift/craft accents.
 */
export function RibbonBowArt({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M24 22C17 12 8 12 8 18C8 23 16 24 24 22ZM24 22C31 12 40 12 40 18C40 23 32 24 24 22Z"
        fill="rgb(var(--soft-rgb))"
        stroke="rgb(var(--accent-text-rgb))"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M24 22L16 38M24 22L32 38"
        stroke="rgb(var(--accent-text-rgb))"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle
        cx="24"
        cy="22"
        r="3"
        fill="rgb(var(--paper-rgb))"
        stroke="rgb(var(--accent-text-rgb))"
        strokeWidth="1.75"
      />
    </svg>
  );
}

