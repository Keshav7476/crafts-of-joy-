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
        terracotta: {
          50: "#fdf4f0",
          100: "#fae5db",
          200: "#f4c8b5",
          300: "#eba385",
          400: "#e0764e",
          500: "#d45a2f",
          600: "#c04520",
          700: "#9f361b",
          800: "#802e1b",
          900: "#682819",
        },
        saffron: {
          50: "#fffbeb",
          100: "#fef3c7",
          200: "#fde68a",
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
        },
        cream: "#fbf7f0",
        earth: {
          900: "#2c1e16",
          800: "#422e22",
          700: "#5c4232",
          600: "#7a5b47",
          200: "#e7ddd1",
          100: "#f3ece2",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-playfair)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
