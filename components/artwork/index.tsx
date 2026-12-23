import React from "react";

export function SakuraBranch({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 480"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <filter id="sakura-soft-blur" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
        <radialGradient id="petal-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F6CBD6" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#EEE8F8" stopOpacity="0.1" />
        </radialGradient>
      </defs>

      <g filter="url(#sakura-soft-blur)">
        {/* Soft ambient wash */}
        <circle cx="470" cy="145" r="140" fill="url(#petal-glow)" />
        <circle cx="310" cy="210" r="95" fill="url(#petal-glow)" />

        {/* Branch */}
        <path
          d="M640 52 C530 88, 430 142, 322 186 C230 222, 165 256, 78 308"
          stroke="#634736"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
        <path
          d="M446 132 C410 88, 372 64, 316 48"
          stroke="#634736"
          strokeWidth="4"
          strokeLinecap="round"
          strokeOpacity="0.38"
        />
        <path
          d="M270 206 C246 254, 212 292, 174 334"
          stroke="#634736"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeOpacity="0.35"
        />

        {/* Blossom clusters */}
        {[
          { cx: 520, cy: 96, s: 1.15 },
          { cx: 445, cy: 130, s: 1.0 },
          { cx: 360, cy: 76, s: 0.9 },
          { cx: 325, cy: 184, s: 1.1 },
          { cx: 244, cy: 222, s: 0.95 },
          { cx: 184, cy: 312, s: 0.85 },
          { cx: 112, cy: 288, s: 0.8 },
          { cx: 565, cy: 162, s: 0.9 },
        ].map((b, idx) => (
          <g
            key={idx}
            transform={`translate(${b.cx} ${b.cy}) scale(${b.s})`}
          >
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-18"
                rx="11"
                ry="16"
                fill={idx % 2 === 0 ? "#F6CBD6" : "#EEE8F8"}
                fillOpacity="0.92"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="6" fill="#A94463" fillOpacity="0.65" />
            <circle cx="0" cy="0" r="2.5" fill="#F4C95D" fillOpacity="0.85" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function FestivePattern({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 900"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <filter id="festive-soft-blur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
      </defs>

      <g filter="url(#festive-soft-blur)" opacity="0.52">
        {/* Tied top curtains / bunting */}
        <path
          d="M0 0 Q180 120 380 0 Q580 110 780 0 Q990 120 1200 0 L1200 28 Q990 142 780 28 Q580 132 380 28 Q180 142 0 28 Z"
          fill="#EEE8F8"
        />
        <path
          d="M0 16 Q180 132 380 16 Q580 122 780 16 Q990 132 1200 16"
          stroke="#C9B8E8"
          strokeWidth="3"
          strokeDasharray="10 8"
        />

        {/* Flowing ribbons */}
        <path
          d="M-40 240 C120 180, 210 340, 360 280 C490 230, 560 150, 720 205"
          stroke="#F6CBD6"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M580 780 C740 700, 880 820, 1040 740 C1120 700, 1170 670, 1240 690"
          stroke="#C9B8E8"
          strokeWidth="9"
          strokeLinecap="round"
        />

        {/* Soft balloons */}
        <g transform="translate(135 560)">
          <ellipse cx="0" cy="0" rx="34" ry="42" fill="#F6CBD6" />
          <path d="M0 42 C-8 72, 10 96, -4 128" stroke="#634736" strokeWidth="1.5" strokeOpacity="0.4" />
        </g>
        <g transform="translate(1070 250)">
          <ellipse cx="0" cy="0" rx="38" ry="46" fill="#C9B8E8" />
          <path d="M0 46 C10 78, -8 104, 6 138" stroke="#634736" strokeWidth="1.5" strokeOpacity="0.4" />
        </g>
        <g transform="translate(1015 315)">
          <ellipse cx="0" cy="0" rx="26" ry="32" fill="#F6CBD6" />
          <path d="M0 32 C-6 58, 6 80, -2 104" stroke="#634736" strokeWidth="1.5" strokeOpacity="0.35" />
        </g>

        {/* Diamonds */}
        <polygon points="230,180 244,198 230,216 216,198" fill="#C9B8E8" />
        <polygon points="910,560 924,578 910,596 896,578" fill="#F6CBD6" />
        <polygon points="520,460 532,474 520,488 508,474" fill="#EEE8F8" />

        {/* Small non-clickable festive dots */}
        <circle cx="170" cy="140" r="6" fill="#F4C95D" fillOpacity="0.7" />
        <circle cx="840" cy="155" r="5" fill="#B3261E" fillOpacity="0.35" />
        <circle cx="310" cy="700" r="7" fill="#C9B8E8" />
        <circle cx="760" cy="640" r="5" fill="#F4C95D" fillOpacity="0.65" />
        <circle cx="1120" cy="520" r="6" fill="#B3261E" fillOpacity="0.3" />
        <circle cx="80" cy="390" r="5" fill="#C9B8E8" />
      </g>
    </svg>
  );
}

export function DriftingPetals() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {[
        { left: "14%", top: "12%", delay: "0s" },
        { left: "42%", top: "6%", delay: "3.2s" },
        { left: "74%", top: "10%", delay: "6.4s" },
        { left: "88%", top: "24%", delay: "1.8s" },
      ].map((p, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className="animate-petal-drift absolute h-5 w-5 opacity-60"
          style={{ left: p.left, top: p.top, animationDelay: p.delay }}
        >
          <path
            d="M12 2C16.5 6.5 19 11.5 16.5 16.5C14 20.5 9.5 20.5 7 16.5C4.5 11.5 7.5 6.5 12 2Z"
            fill={idx % 2 === 0 ? "#F6CBD6" : "#EEE8F8"}
          />
        </svg>
      ))}
    </div>
  );
}

export function FloatingBalloons({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-center justify-center gap-6 select-none ${className}`}
    >
      {[
        { color: "#F6CBD6", accent: "#A94463", delay: "0s" },
        { color: "#C9B8E8", accent: "#634736", delay: "1.4s" },
        { color: "#F4C95D", accent: "#B3261E", delay: "2.6s" },
      ].map((b, idx) => (
        <svg
          key={idx}
          viewBox="0 0 36 56"
          className="animate-balloon-float h-12 w-8 opacity-80"
          style={{ animationDelay: b.delay }}
          fill="none"
        >
          <ellipse cx="18" cy="18" rx="13" ry="16" fill={b.color} />
          <path
            d="M18 34 C15 41, 21 47, 17 54"
            stroke={b.accent}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </div>
  );
}

/* Consistent 1.5px-stroke gifting illustrations */

export function GiftTagArt({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 22L24 6H38C40.2 6 42 7.8 42 10V24L26 40C24.4 41.6 21.9 41.6 20.3 40L8 27.7C6.4 26.1 6.4 23.6 8 22Z"
        fill="#F6CBD6"
        fillOpacity="0.45"
        stroke="#A94463"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="33" cy="15" r="2.5" fill="#FDF9F3" stroke="#A94463" strokeWidth="1.5" />
      <path d="M16 24H26M16 29H22" stroke="#634736" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function KeyArt({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle
        cx="17"
        cy="20"
        r="8"
        fill="#EEE8F8"
        stroke="#A94463"
        strokeWidth="1.5"
      />
      <circle cx="17" cy="20" r="2.5" fill="#FDF9F3" stroke="#A94463" strokeWidth="1.5" />
      <path
        d="M23.5 24.5L39 36M34 32.5L37 29M37.5 35L40.5 31.5"
        stroke="#A94463"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WrappedGiftArt({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect
        x="10"
        y="22"
        width="36"
        height="24"
        rx="4"
        fill="#F6CBD6"
        fillOpacity="0.5"
        stroke="#A94463"
        strokeWidth="1.5"
      />
      <rect
        x="8"
        y="16"
        width="40"
        height="7"
        rx="3"
        fill="#EEE8F8"
        stroke="#A94463"
        strokeWidth="1.5"
      />
      <path d="M28 16V46" stroke="#A94463" strokeWidth="1.5" />
      <path
        d="M28 16C24 10 17 10 17 13.5C17 16 23 16 28 16ZM28 16C32 10 39 10 39 13.5C39 16 33 16 28 16Z"
        fill="#F4C95D"
        fillOpacity="0.7"
        stroke="#A94463"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EnvelopeArt({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect
        x="6"
        y="12"
        width="36"
        height="24"
        rx="4"
        fill="#EEE8F8"
        stroke="#A94463"
        strokeWidth="1.5"
      />
      <path
        d="M8 14L24 26L40 14"
        stroke="#A94463"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RibbonArt({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 12C9 7 4 7 4 10C4 12.5 8 12.5 12 12ZM12 12C15 7 20 7 20 10C20 12.5 16 12.5 12 12ZM12 12L8.5 20M12 12L15.5 20"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StallArt({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 9L5.5 4H18.5L20 9M4 9C4 10.7 5.3 12 7 12C8.7 12 10 10.7 10 9C10 10.7 11.3 12 13 12C14.7 12 16 10.7 16 9C16 10.7 17.3 12 19 12C19.6 12 20 11.5 20 9M5 12V20H19V12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
