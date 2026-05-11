import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--color-background)",
        foreground: "var(--color-foreground)",
        primary: {
          light: "#0ea5e9", // sky-500
          DEFAULT: "#0284c7", // sky-600
          dark: "#0369a1", // sky-700
        },
        surface: {
          light: "#f8fafc", // slate-50
          DEFAULT: "#f1f5f9", // slate-100
          dark: "#e2e8f0", // slate-200
        },
        elevated: {
          light: "#ffffff",
          DEFAULT: "#f8fafc", // slate-50
          dark: "#1e293b", // slate-800
        },
        border: "var(--color-border)",
        muted: "var(--color-muted)",
      },
      keyframes: {
        "slide-in-right": {
          "0%": { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
      },
      animation: {
        "slide-in-right": "slide-in-right 0.3s ease-out",
      },
    },
  },
  plugins: [],
} satisfies Config;
