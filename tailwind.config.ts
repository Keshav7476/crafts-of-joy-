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
        accent: "rgb(var(--accent-rgb) / <alpha-value>)",
        "accent-text": "rgb(var(--accent-text-rgb) / <alpha-value>)",
        desk: "rgb(var(--desk-rgb) / <alpha-value>)",
        soft: "rgb(var(--soft-rgb) / <alpha-value>)",
        blob: "rgb(var(--blob-rgb) / <alpha-value>)",
        paper: "rgb(var(--paper-rgb) / <alpha-value>)",
        "input-bg": "rgb(var(--input-bg-rgb) / <alpha-value>)",
        ink: "rgb(var(--ink-rgb) / <alpha-value>)",
        "ink-2": "rgb(var(--ink-2-rgb) / <alpha-value>)",
        success: "rgb(var(--success-rgb) / <alpha-value>)",
        danger: "rgb(var(--danger-rgb) / <alpha-value>)",
        warning: "rgb(var(--warning-rgb) / <alpha-value>)",
        ig: {
          start: "#F09433",
          mid: "#DC2743",
          end: "#BC1888",
        },
      },
      fontFamily: {
        sans: ["var(--font-nunito)", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      fontSize: {
        display: ["clamp(1.9rem, 2.6vw + 1rem, 3.5rem)", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
        heading: ["clamp(1.6rem, 3vw + 0.6rem, 3rem)", { lineHeight: "1.15", letterSpacing: "-0.015em" }],
        subheading: ["1.25rem", { lineHeight: "1.3" }],
        body: ["1rem", { lineHeight: "1.65" }],
        "body-lg": ["1.125rem", { lineHeight: "1.65" }],
        small: ["0.875rem", { lineHeight: "1.5" }],
      },
      maxWidth: {
        card: "1120px",
      },
      boxShadow: {
        card: "0 24px 60px -24px rgb(var(--ink-rgb) / 0.22), 0 8px 20px -10px rgb(var(--ink-rgb) / 0.10)",
        panel: "0 14px 36px -18px rgb(var(--ink-rgb) / 0.16), 0 4px 12px -6px rgb(var(--ink-rgb) / 0.08)",
        accent: "0 10px 24px -10px rgb(var(--accent-rgb) / 0.45)",
        pill: "0 16px 40px -18px rgb(var(--ink-rgb) / 0.24), 0 4px 12px -6px rgb(var(--ink-rgb) / 0.10)",
      },
      spacing: {
        18: "4.5rem",
      },
      borderRadius: {
        xl: "0.75rem",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
