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
        cream: "#FDF9F3",
        sakura: {
          100: "#FCEBF0",
          200: "#F6CBD6",
          300: "#EC9FB3",
          600: "#A94463",
          700: "#8F3652",
        },
        lavender: {
          100: "#EEE8F8",
          300: "#C9B8E8",
        },
        wood: {
          100: "#F5EEE6",
          200: "#E4D7CA",
          700: "#634736",
          900: "#35241A",
        },
        success: "#2F6B45",
        danger: "#B3261E",
        warning: "#F4C95D",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-instrument-serif)", "Georgia", "serif"],
      },
      boxShadow: {
        glass:
          "0 12px 32px -12px rgba(53, 36, 26, 0.12), 0 2px 8px -2px rgba(53, 36, 26, 0.06)",
        soft: "0 6px 20px -8px rgba(53, 36, 26, 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
