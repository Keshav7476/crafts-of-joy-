import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        desk: "rgb(var(--desk-rgb) / <alpha-value>)",
        paper: "rgb(var(--paper-rgb) / <alpha-value>)",
        accent: "rgb(var(--accent-rgb) / <alpha-value>)",
        "accent-text": "rgb(var(--accent-text-rgb) / <alpha-value>)",
        soft: "rgb(var(--soft-rgb) / <alpha-value>)",
        blob: "rgb(var(--blob-rgb) / <alpha-value>)",
        ink: "rgb(var(--ink-rgb) / <alpha-value>)",
        "ink-2": "rgb(var(--ink-2-rgb) / <alpha-value>)",
        success: "rgb(var(--success-rgb) / <alpha-value>)",
        "success-text": "rgb(var(--success-text-rgb) / <alpha-value>)",
        danger: "rgb(var(--danger-rgb) / <alpha-value>)",
        "danger-text": "rgb(var(--danger-text-rgb) / <alpha-value>)",
        warning: "#F4C95D",
        warningInk: "#2B1F1B",
      },
      fontFamily: {
        sans: ["var(--font-nunito)", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      fontSize: {
        display: [
          "clamp(1.9rem, 2.6vw + 1rem, 3.5rem)",
          { lineHeight: "1.1", letterSpacing: "-0.025em" },
        ],
        heading: [
          "clamp(1.6rem, 3vw + 0.6rem, 3rem)",
          { lineHeight: "1.15", letterSpacing: "-0.02em" },
        ],
        subheading: ["1.25rem", { lineHeight: "1.3" }],
        body: ["1rem", { lineHeight: "1.65" }],
        "body-lg": ["1.125rem", { lineHeight: "1.65" }],
        small: ["0.875rem", { lineHeight: "1.5" }],
      },
      boxShadow: {
        card: "0 24px 56px -18px rgb(var(--shadow-rgb) / 0.18), 0 4px 16px -4px rgb(var(--shadow-rgb) / 0.08)",
        panel: "0 16px 36px -14px rgb(var(--shadow-rgb) / 0.15), 0 2px 10px -2px rgb(var(--shadow-rgb) / 0.06)",
        accent: "0 10px 24px -8px rgb(var(--accent-rgb) / 0.42)",
        pill: "0 14px 32px -12px rgb(var(--shadow-rgb) / 0.20), 0 4px 12px -4px rgb(var(--shadow-rgb) / 0.08)",
      },
      maxWidth: {
        card: "1120px",
      },
    },
  },
  plugins: [],
};

export default config;
