import * as React from "react";

export type ArtBlobVariant = "bouquet" | "balloons" | "ribbon" | "gift";

export interface ArtBlobProps {
  variant?: ArtBlobVariant;
  className?: string;
}

/**
 * Minimal theme-aware artwork over a soft circular blurred blob.
 * Homepage uses "bouquet" (5 blossoms: 2 blurred back + 3 sharp front, stems,
 * sparkles, and 3 slow drifting petals). Secondary pages use "balloons",
 * "ribbon", or "gift".
 */
export function ArtBlob({ variant = "bouquet", className = "" }: ArtBlobProps) {
  if (variant === "balloons") {
    return (
      <div className={`relative mx-auto flex h-36 w-36 items-center justify-center ${className}`} aria-hidden="true">
        <div className="art-blob-blur absolute inset-2 rounded-full bg-blob" />
        <svg viewBox="0 0 120 120" fill="none" className="relative z-10 h-32 w-32">
          <path d="M44 68 C40 86, 54 96, 58 112" stroke="rgb(var(--ink-2-rgb))" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
          <path d="M68 62 C70 82, 62 96, 60 112" stroke="rgb(var(--ink-2-rgb))" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
          <path d="M84 74 C80 90, 68 98, 62 112" stroke="rgb(var(--ink-2-rgb))" strokeWidth="1.5" strokeLinecap="round" opacity="0.45" />
          <ellipse cx="44" cy="48" rx="16" ry="20" fill="rgb(var(--soft-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.6" />
          <ellipse cx="68" cy="40" rx="17" ry="22" fill="rgb(var(--accent-rgb))" opacity="0.9" />
          <ellipse cx="85" cy="54" rx="13" ry="17" fill="rgb(var(--blob-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.4" />
        </svg>
      </div>
    );
  }

  if (variant === "ribbon") {
    return (
      <div className={`relative mx-auto flex h-36 w-36 items-center justify-center ${className}`} aria-hidden="true">
        <div className="art-blob-blur absolute inset-2 rounded-full bg-blob" />
        <svg viewBox="0 0 120 120" fill="none" className="relative z-10 h-28 w-28">
          <path
            d="M60 56 C38 30, 14 44, 24 62 C32 74, 48 68, 60 56 Z"
            fill="rgb(var(--soft-rgb))"
            stroke="rgb(var(--accent-rgb))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M60 56 C82 30, 106 44, 96 62 C88 74, 72 68, 60 56 Z"
            fill="rgb(var(--soft-rgb))"
            stroke="rgb(var(--accent-rgb))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M54 62 L38 100 L50 92 L58 102 Z" fill="rgb(var(--accent-rgb))" opacity="0.9" />
          <path d="M66 62 L82 100 L70 92 L62 102 Z" fill="rgb(var(--accent-rgb))" opacity="0.9" />
          <circle cx="60" cy="56" r="8" fill="rgb(var(--accent-rgb))" />
        </svg>
      </div>
    );
  }

  if (variant === "gift") {
    return (
      <div className={`relative mx-auto flex h-36 w-36 items-center justify-center ${className}`} aria-hidden="true">
        <div className="art-blob-blur absolute inset-2 rounded-full bg-blob" />
        <svg viewBox="0 0 120 120" fill="none" className="relative z-10 h-28 w-28">
          <rect x="24" y="54" width="72" height="44" rx="8" fill="rgb(var(--soft-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="2" />
          <rect x="18" y="40" width="84" height="16" rx="6" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="2" />
          <rect x="54" y="40" width="12" height="58" fill="rgb(var(--accent-rgb))" opacity="0.9" />
          <path d="M60 40 C48 18, 30 24, 38 40 M60 40 C72 18, 90 24, 82 40" stroke="rgb(var(--accent-rgb))" strokeWidth="2.4" strokeLinecap="round" fill="rgb(var(--blob-rgb))" />
          <path d="M98 20 L100 25 L105 27 L100 29 L98 34 L96 29 L91 27 L96 25 Z" fill="rgb(var(--accent-rgb))" opacity="0.7" />
        </svg>
      </div>
    );
  }

  // Homepage Bouquet: 5 blossoms (2 blurred back, 3 sharp front), stems, blob, 3 sparkles, 3 drifting petals
  return (
    <div
      className={`relative mx-auto flex h-[300px] w-full max-w-[340px] items-center justify-center sm:h-[360px] sm:max-w-[380px] ${className}`}
      aria-hidden="true"
    >
      {/* Blurred circular blob behind the bouquet */}
      <div className="art-blob-blur absolute h-64 w-64 rounded-full bg-blob sm:h-72 sm:w-72" />

      {/* 3 slow drifting petals strictly within homepage artwork area */}
      <span
        className="animate-greeting-petal absolute left-10 top-6 h-2.5 w-4 rounded-full bg-accent/35"
        style={{ animationDuration: "11s", animationDelay: "0s" }}
      />
      <span
        className="animate-greeting-petal absolute right-12 top-4 h-2 w-3.5 rounded-full bg-blob"
        style={{ animationDuration: "14s", animationDelay: "3s" }}
      />
      <span
        className="animate-greeting-petal absolute left-1/2 top-2 h-2 w-3 rounded-full bg-accent/25"
        style={{ animationDuration: "13s", animationDelay: "6s" }}
      />

      <svg viewBox="0 0 320 320" fill="none" className="relative z-10 h-full w-full">
        {/* Thin stems */}
        <path d="M160 285 C158 228, 134 184, 118 134" stroke="rgb(var(--ink-2-rgb))" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
        <path d="M160 285 C160 220, 160 176, 162 110" stroke="rgb(var(--ink-2-rgb))" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
        <path d="M160 285 C164 228, 190 186, 212 138" stroke="rgb(var(--ink-2-rgb))" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
        <path d="M160 285 C144 238, 108 212, 92 178" stroke="rgb(var(--ink-2-rgb))" strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
        <path d="M160 285 C176 238, 214 214, 232 180" stroke="rgb(var(--ink-2-rgb))" strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />

        {/* Small stem bow */}
        <path d="M160 248 C144 236, 138 252, 156 252 M160 248 C176 236, 182 252, 164 252" stroke="rgb(var(--accent-rgb))" strokeWidth="2" fill="rgb(var(--soft-rgb))" strokeLinecap="round" />

        {/* 2 blurred back blossoms */}
        <g className="art-petal-blur" transform="translate(96 168) scale(0.76)" opacity="0.82">
          <circle cx="0" cy="-18" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="17" cy="-6" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="11" cy="14" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="-11" cy="14" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="-17" cy="-6" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="0" cy="0" r="8" fill="rgb(var(--accent-rgb))" opacity="0.55" />
        </g>
        <g className="art-petal-blur" transform="translate(228 172) scale(0.72)" opacity="0.78">
          <circle cx="0" cy="-18" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="17" cy="-6" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="11" cy="14" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="-11" cy="14" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="-17" cy="-6" r="14" fill="rgb(var(--soft-rgb))" />
          <circle cx="0" cy="0" r="8" fill="rgb(var(--accent-rgb))" opacity="0.55" />
        </g>

        {/* 3 sharp front blossoms */}
        <g transform="translate(118 130) scale(0.92) rotate(-14)">
          <ellipse cx="0" cy="-22" rx="14" ry="20" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="21" cy="-7" rx="14" ry="20" transform="rotate(72 21 -7)" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="13" cy="18" rx="14" ry="20" transform="rotate(144 13 18)" fill="rgb(var(--soft-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="-13" cy="18" rx="14" ry="20" transform="rotate(216 -13 18)" fill="rgb(var(--soft-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="-21" cy="-7" rx="14" ry="20" transform="rotate(288 -21 -7)" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="8" fill="rgb(var(--accent-rgb))" />
          <circle cx="0" cy="0" r="3" fill="rgb(var(--warning-rgb))" />
        </g>
        <g transform="translate(162 104) scale(1.06) rotate(8)">
          <ellipse cx="0" cy="-22" rx="14" ry="20" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="21" cy="-7" rx="14" ry="20" transform="rotate(72 21 -7)" fill="rgb(var(--soft-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="13" cy="18" rx="14" ry="20" transform="rotate(144 13 18)" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="-13" cy="18" rx="14" ry="20" transform="rotate(216 -13 18)" fill="rgb(var(--soft-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="-21" cy="-7" rx="14" ry="20" transform="rotate(288 -21 -7)" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="8" fill="rgb(var(--accent-rgb))" />
          <circle cx="0" cy="0" r="3" fill="rgb(var(--warning-rgb))" />
        </g>
        <g transform="translate(210 136) scale(0.88) rotate(22)">
          <ellipse cx="0" cy="-22" rx="14" ry="20" fill="rgb(var(--soft-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="21" cy="-7" rx="14" ry="20" transform="rotate(72 21 -7)" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="13" cy="18" rx="14" ry="20" transform="rotate(144 13 18)" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="-13" cy="18" rx="14" ry="20" transform="rotate(216 -13 18)" fill="rgb(var(--soft-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <ellipse cx="-21" cy="-7" rx="14" ry="20" transform="rotate(288 -21 -7)" fill="rgb(var(--paper-rgb))" stroke="rgb(var(--accent-rgb))" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="8" fill="rgb(var(--accent-rgb))" />
          <circle cx="0" cy="0" r="3" fill="rgb(var(--warning-rgb))" />
        </g>

        {/* 3 small four-point sparkles */}
        <path d="M72 96 L75 104 L83 107 L75 110 L72 118 L69 110 L61 107 L69 104 Z" fill="rgb(var(--accent-rgb))" opacity="0.65" />
        <path d="M248 76 L250 82 L256 84 L250 86 L248 92 L246 86 L240 84 L246 82 Z" fill="rgb(var(--accent-rgb))" opacity="0.6" />
        <path d="M254 226 L256 231 L261 233 L256 235 L254 240 L252 235 L247 233 L252 231 Z" fill="rgb(var(--accent-rgb))" opacity="0.5" />
      </svg>
    </div>
  );
}
