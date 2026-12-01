import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: "#65AD91",
        action: "#34745C",
        cream: "#FFF9ED",
        sun: "#F5CA70",
        sky: "#9CCCE9",
        peach: "#F2AB96",
        lilac: "#D7C9ED",
        ink: "#29483D",
        "ink-soft": "#64786D",
      },
      borderRadius: {
        card: "24px",
      },
      boxShadow: {
        glass: "0 14px 40px -18px rgba(41, 72, 61, 0.28)",
        soft: "0 8px 24px -14px rgba(41, 72, 61, 0.24)",
      },
      fontFamily: {
        sans: [
          "Inter",
          "Noto Sans SC",
          "-apple-system",
          "BlinkMacSystemFont",
          "PingFang SC",
          "Microsoft YaHei",
          "sans-serif",
        ],
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "soft-pulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
      },
      animation: {
        "fade-up": "fade-up 260ms ease-out both",
        "fade-in": "fade-in 200ms ease-out both",
        "soft-pulse": "soft-pulse 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
