import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui"],
      },
      colors: {
        ink: {
          50: "#f6f5f1",
          100: "#eceae1",
          200: "#d6d1bf",
          300: "#b9b19a",
          400: "#938868",
          500: "#6f6447",
          600: "#4e4531",
          700: "#302a1d",
          800: "#1c1911",
          900: "#0d0b07",
        },
        accent: {
          rose: "#e86a6a",
          amber: "#eab661",
          jade: "#5fa079",
          sky: "#6ea4c9",
        },
      },
      boxShadow: {
        card: "0 10px 30px -10px rgba(0,0,0,0.35), 0 2px 6px -1px rgba(0,0,0,0.2)",
        soft: "0 2px 12px -2px rgba(0,0,0,0.25)",
      },
      backgroundImage: {
        felt: "radial-gradient(ellipse at top, rgba(255,255,255,0.08), transparent 55%), radial-gradient(ellipse at bottom, rgba(0,0,0,0.35), transparent 55%)",
      },
    },
  },
} satisfies Config;
