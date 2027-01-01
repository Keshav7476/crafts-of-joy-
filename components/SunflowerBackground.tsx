import type { CSSProperties } from "react";

// Deterministic Fibonacci phyllotaxis seed positions (golden angle 137.508 deg)
const GOLDEN_ANGLE = (137.508 * Math.PI) / 180;
const SEEDS = Array.from({ length: 64 }, (_, i) => {
  const r = 2.9 * Math.sqrt(i + 0.5);
  const theta = i * GOLDEN_ANGLE;
  const x = Number((Math.cos(theta) * r).toFixed(1));
  const y = Number((Math.sin(theta) * r).toFixed(1));
  const dotR = Number((1.15 + (i / 64) * 0.95).toFixed(2));
  const fill =
    i < 16
      ? "#5c3b20"
      : i < 38
      ? i % 2 === 0
        ? "#7b4e27"
        : "#4a2d18"
      : i % 3 === 0
      ? "#b97a34"
      : "#8f5928";
  return { x, y, r: dotR, fill };
});

// Subtle organic variation across 18 back and 18 front petals
const BACK_PETALS = Array.from({ length: 18 }, (_, i) => ({
  angle: Number((i * 20 + 9.5 + (i % 3 === 0 ? 1.4 : -0.8)).toFixed(1)),
  len: Number((0.94 + ((i * 7) % 5) * 0.028).toFixed(3)),
  wid: Number((0.92 + ((i * 3) % 4) * 0.04).toFixed(3)),
}));

const FRONT_PETALS = Array.from({ length: 18 }, (_, i) => ({
  angle: Number((i * 20 + (i % 2 === 0 ? -1.1 : 1.2)).toFixed(1)),
  len: Number((0.92 + ((i * 5) % 5) * 0.032).toFixed(3)),
  wid: Number((0.95 + ((i * 4) % 3) * 0.045).toFixed(3)),
}));

const INNER_FLORETS = Array.from({ length: 24 }, (_, i) => i * 15);

function SunflowerDefs() {
  return (
    <defs>
      {/* Rich sunlit petal gradients */}
      <linearGradient id="sf-petal-back" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#b85d0b" />
        <stop offset="35%" stopColor="#df8612" />
        <stop offset="78%" stopColor="#f3ac1d" />
        <stop offset="100%" stopColor="#fcd25a" />
      </linearGradient>

      <linearGradient id="sf-petal-front" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#d97706" />
        <stop offset="28%" stopColor="#f59e0b" />
        <stop offset="72%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#fde68a" />
      </linearGradient>

      {/* Deep espresso radial disc */}
      <radialGradient id="sf-disc" cx="46%" cy="44%" r="58%">
        <stop offset="0%" stopColor="#2c1a0f" />
        <stop offset="48%" stopColor="#3f2516" />
        <stop offset="82%" stopColor="#5e371b" />
        <stop offset="100%" stopColor="#8a521f" />
      </radialGradient>

      {/* Botanical leaf gradients */}
      <linearGradient id="sf-leaf-main" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#879c63" />
        <stop offset="55%" stopColor="#657b47" />
        <stop offset="100%" stopColor="#4c5e35" />
      </linearGradient>

      <linearGradient id="sf-leaf-soft" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stopColor="#55693c" />
        <stop offset="100%" stopColor="#7c9258" />
      </linearGradient>

      {/* Soft natural stem gradient */}
      <linearGradient id="sf-stem" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#506439" />
        <stop offset="50%" stopColor="#687f4a" />
        <stop offset="100%" stopColor="#4a5c34" />
      </linearGradient>

      {/* Subtle shadow behind flower head for depth */}
      <radialGradient id="sf-halo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(217, 119, 6, 0.22)" />
        <stop offset="65%" stopColor="rgba(251, 191, 36, 0.08)" />
        <stop offset="100%" stopColor="rgba(251, 191, 36, 0)" />
      </radialGradient>
    </defs>
  );
}

function SunflowerHead({
  scale = 1,
  nodDelay = "0s",
}: {
  scale?: number;
  nodDelay?: string;
}) {
  return (
    <g transform={`scale(${scale})`}>
      <g className="sunflower-nod" style={{ animationDelay: nodDelay }}>
        {/* Warm sunlit aura behind the petals */}
        <circle r="102" fill="url(#sf-halo)" />

        {/* Back layer: slightly deeper, fuller petals for 3D overlap */}
        <g opacity="0.96">
          {BACK_PETALS.map((p, idx) => (
            <g
              key={`bp-${idx}`}
              transform={`rotate(${p.angle}) scale(${p.wid}, ${p.len})`}
            >
              <path
                d="M0,-22 C-9,-38 -11,-64 -1.2,-82 C0,-84.5 0.6,-84.5 1.2,-82 C11,-64 9,-38 0,-22 Z"
                fill="url(#sf-petal-back)"
              />
            </g>
          ))}
        </g>

        {/* Front layer: luminous golden petals with delicate midrib */}
        <g>
          {FRONT_PETALS.map((p, idx) => (
            <g
              key={`fp-${idx}`}
              transform={`rotate(${p.angle}) scale(${p.wid}, ${p.len})`}
            >
              <path
                d="M0,-20 C-7.5,-36 -9.5,-58 -1,-76 C0,-78 0.4,-78 1,-76 C9.5,-58 7.5,-36 0,-20 Z"
                fill="url(#sf-petal-front)"
              />
              <path
                d="M0,-24 L0,-68"
                stroke="#d97706"
                strokeWidth="0.65"
                strokeLinecap="round"
                opacity="0.28"
              />
            </g>
          ))}
        </g>

        {/* Delicate collar of golden ray florets */}
        <g>
          {INNER_FLORETS.map((angle) => (
            <ellipse
              key={`fl-${angle}`}
              cx="0"
              cy="-27"
              rx="2.3"
              ry="4.2"
              fill="#f59e0b"
              opacity="0.72"
              transform={`rotate(${angle})`}
            />
          ))}
        </g>

        {/* Rich espresso seed disc */}
        <circle r="27" fill="url(#sf-disc)" />
        <circle
          r="26.5"
          fill="none"
          stroke="#c27a1e"
          strokeWidth="1.2"
          opacity="0.45"
        />

        {/* Fibonacci spiral seeds */}
        <g>
          {SEEDS.map((s, idx) => (
            <circle
              key={`sd-${idx}`}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={s.fill}
              opacity="0.86"
            />
          ))}
        </g>
      </g>
    </g>
  );
}

/**
 * Authentic cordate (heart-shaped) sunflower leaf anchored at petiole base (0,0),
 * pointing upward (-Y) so placement/rotation/scale stay clean and consistent.
 */
function SunflowerLeaf({
  x,
  y,
  rotate = 0,
  scale = 1,
  flip = false,
  soft = false,
}: {
  x: number;
  y: number;
  rotate?: number;
  scale?: number;
  flip?: boolean;
  soft?: boolean;
}) {
  const sx = flip ? -scale : scale;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${sx}, ${scale})`}>
      {/* Slender petiole stalk joining the stem */}
      <path
        d="M0,2 C-1,-8 -1,-16 0,-22"
        fill="none"
        stroke="url(#sf-stem)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Broad heart-shaped serrated-hint sunflower blade */}
      <path
        d="M0,-18 C-16,-14 -30,-22 -34,-36 C-38,-48 -33,-62 -24,-74 C-16,-86 -8,-98 0,-112 C8,-98 16,-86 24,-74 C33,-62 38,-48 34,-36 C30,-22 16,-14 0,-18 Z"
        fill={soft ? "url(#sf-leaf-soft)" : "url(#sf-leaf-main)"}
      />
      {/* Subtle sunlit half-blade highlight for botanical depth */}
      <path
        d="M0,-18 C16,-14 30,-22 34,-36 C38,-48 33,-62 24,-74 C16,-86 8,-98 0,-112 Z"
        fill="#a3b97b"
        opacity="0.18"
      />
      {/* Primary midrib vein */}
      <path
        d="M0,-18 C-1,-44 1,-76 0,-106"
        fill="none"
        stroke="#3e4f2b"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.48"
      />
      {/* Delicate lateral veins */}
      <g
        fill="none"
        stroke="#3e4f2b"
        strokeWidth="1.05"
        strokeLinecap="round"
        opacity="0.34"
      >
        <path d="M0,-32 C-11,-34 -21,-39 -27,-45" />
        <path d="M0,-32 C11,-34 21,-39 27,-45" />
        <path d="M0,-52 C-12,-56 -22,-62 -27,-68" />
        <path d="M0,-52 C12,-56 22,-62 27,-68" />
        <path d="M0,-74 C-9,-78 -16,-83 -20,-88" />
        <path d="M0,-74 C9,-78 16,-83 20,-88" />
      </g>
    </g>
  );
}

/**
 * Half-opening botanical sunflower bud anchored at base (0,0), pointing up (-Y).
 */
function SunflowerBud({
  x,
  y,
  rotate = 0,
  scale = 1,
  nodDelay = "-1s",
}: {
  x: number;
  y: number;
  rotate?: number;
  scale?: number;
  nodDelay?: string;
}) {
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
      <g className="sunflower-nod" style={{ animationDelay: nodDelay }}>
        {/* Golden petals gently peeking out from the bud */}
        <path
          d="M-8,-18 C-12,-34 -8,-50 -2,-58 C4,-50 6,-32 2,-18 Z"
          fill="url(#sf-petal-back)"
        />
        <path
          d="M8,-18 C12,-34 8,-50 2,-58 C-4,-50 -6,-32 -2,-18 Z"
          fill="url(#sf-petal-front)"
        />
        <path
          d="M-4,-18 C-7,-38 -4,-54 0,-64 C4,-54 7,-38 4,-18 Z"
          fill="url(#sf-petal-front)"
        />

        {/* Rounded green calyx cup */}
        <path
          d="M-2,2 C-18,0 -24,-14 -20,-28 C-12,-18 -4,-14 0,-14 C4,-14 12,-18 20,-28 C24,-14 18,0 2,2 Z"
          fill="url(#sf-leaf-main)"
        />

        {/* Layered pointed sepals clasping the golden tip */}
        <path
          d="M-19,-22 C-24,-34 -20,-48 -11,-55 C-11,-42 -8,-30 -4,-20 Z"
          fill="url(#sf-leaf-soft)"
        />
        <path
          d="M19,-22 C24,-34 20,-48 11,-55 C11,-42 8,-30 4,-20 Z"
          fill="url(#sf-leaf-main)"
        />
        <path
          d="M-10,-16 C-8,-32 -4,-44 0,-52 C4,-44 8,-32 10,-16 C4,-11 -4,-11 -10,-16 Z"
          fill="#6e864c"
        />
        <path
          d="M0,-14 L0,-46"
          stroke="#3e4f2b"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.38"
        />
      </g>
    </g>
  );
}

// Lively shower of drifting golden sunflower petals
const DRIFTING_PETALS: Array<{
  left: string;
  size: number;
  variant: "a" | "b";
  duration: string;
  delay: string;
  fill: string;
}> = [
  { left: "12%", size: 15, variant: "a", duration: "13s", delay: "-1s", fill: "#fbbf24" },
  { left: "31%", size: 17, variant: "b", duration: "15s", delay: "-7s", fill: "#fcd34d" },
  { left: "50%", size: 14, variant: "a", duration: "14s", delay: "-4s", fill: "#f59e0b" },
  { left: "69%", size: 16, variant: "b", duration: "12s", delay: "-9s", fill: "#fbbf24" },
  { left: "88%", size: 15, variant: "a", duration: "15s", delay: "-2s", fill: "#ea980c" },
];

export function SunflowerBackground() {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-x-0 top-0 z-0 h-[100lvh] overflow-hidden"
    >
      {/* Seamless warm sunlit wash */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_48%_at_92%_6%,_rgba(251,191,36,0.22),_transparent_68%),radial-gradient(ellipse_52%_42%_at_4%_94%,_rgba(245,158,11,0.12),_transparent_70%),radial-gradient(ellipse_48%_36%_at_18%_18%,_rgba(212,90,47,0.06),_transparent_72%)]" />

      {/* Upper-right primary botanical sunflower spray (bloom + companion + delicate bud) */}
      <svg
        viewBox="0 0 420 380"
        className="sunflower-sway-branch transform-gpu absolute -right-14 -top-10 w-72 opacity-90 sm:-right-8 sm:-top-8 sm:w-[24rem] lg:-right-6 lg:-top-6 lg:w-[30rem]"
      >
        <SunflowerDefs />

        {/* Delicate upper-left bud shoot */}
        <path
          d="M300,66 C246,46 190,44 142,64"
          fill="none"
          stroke="url(#sf-stem)"
          strokeWidth="4.2"
          strokeLinecap="round"
          opacity="0.88"
        />

        {/* Main sweeping stem */}
        <path
          d="M432,-4 C352,30 282,82 222,162"
          fill="none"
          stroke="url(#sf-stem)"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Secondary stem arching to companion bloom */}
        <path
          d="M342,38 C326,92 316,136 308,188"
          fill="none"
          stroke="url(#sf-stem)"
          strokeWidth="5.5"
          strokeLinecap="round"
          opacity="0.9"
        />

        {/* Clean, uncluttered botanical leaves */}
        <SunflowerLeaf x={282} y={84} rotate={-72} scale={0.72} soft />
        <SunflowerLeaf x={352} y={36} rotate={152} scale={0.82} flip />
        <SunflowerLeaf x={256} y={138} rotate={-142} scale={0.62} flip soft />

        {/* Delicate half-opening bud */}
        <SunflowerBud x={142} y={64} rotate={-110} scale={0.72} nodDelay="-2.1s" />

        {/* Smaller companion bloom slightly softer in depth */}
        <g transform="translate(310, 198)" opacity="0.88">
          <SunflowerHead scale={0.56} nodDelay="-1.6s" />
        </g>

        {/* Hero sunflower bloom */}
        <g transform="translate(210, 174)">
          <SunflowerHead scale={0.94} nodDelay="-0.4s" />
        </g>
      </svg>

      {/* Bottom-left waving sunflower cluster (original 2-flower layout, improved botanical leaves, softly faded) */}
      <svg
        viewBox="0 0 320 460"
        className="transform-gpu absolute -bottom-8 -left-10 w-60 opacity-30 sm:-left-6 sm:w-80 sm:opacity-40 sm:blur-[0.8px] sm:[mask-image:linear-gradient(to_top_right,_black_35%,_transparent_92%)] lg:-bottom-8 lg:-left-2 lg:w-[23rem]"
      >
        {/* Back tall sunflower */}
        <g className="sunflower-sway-b" style={{ animationDelay: "-2s" }}>
          <path
            d="M150,468 C142,360 158,250 184,132"
            fill="none"
            stroke="url(#sf-stem)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <SunflowerLeaf x={148} y={322} rotate={-58} scale={0.72} soft />
          <SunflowerLeaf x={162} y={256} rotate={54} scale={0.76} flip />
          <g transform="translate(184, 132)">
            <SunflowerHead scale={0.76} nodDelay="-1.8s" />
          </g>
        </g>

        {/* Front lower sunflower */}
        <g className="sunflower-sway-a" style={{ animationDelay: "-0.6s" }}>
          <path
            d="M92,468 C94,392 104,316 112,248"
            fill="none"
            stroke="url(#sf-stem)"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <SunflowerLeaf x={96} y={366} rotate={-62} scale={0.82} soft />
          <SunflowerLeaf x={106} y={334} rotate={58} scale={0.68} flip />
          <g transform="translate(112, 246)">
            <SunflowerHead scale={0.95} nodDelay="-0.3s" />
          </g>
        </g>
      </svg>

      {/* Lively falling golden sunflower petals */}
      {DRIFTING_PETALS.map((petal, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 38"
          width={petal.size}
          height={Math.round(petal.size * 1.55)}
          className={`absolute top-0 ${
            petal.variant === "a" ? "sunflower-petal-a" : "sunflower-petal-b"
          }`}
          style={
            {
              left: petal.left,
              "--petal-dur": petal.duration,
              "--petal-delay": petal.delay,
            } as CSSProperties
          }
        >
          <path
            d="M12,2 C4,12 3,26 12,36 C21,26 20,12 12,2 Z"
            fill={petal.fill}
            opacity="0.92"
          />
          <path
            d="M12,6 L12,32"
            stroke="#d97706"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.32"
          />
        </svg>
      ))}
    </div>
  );
}
