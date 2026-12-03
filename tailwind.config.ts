import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#4F46E5",
          dark: "#4338CA",
          light: "#818CF8",
        },
        accent: {
          DEFAULT: "#06B6D4",
          purple: "#9333EA",
        },
        ink: {
          DEFAULT: "#0F172A",
          2: "#475569",
        },
        paper: "#F8FAFC",
      },
      borderRadius: {
        zm: "14px",
      },
      backgroundImage: {
        "brand-gradient":
          "linear-gradient(100deg,#312E81 0%,#4F46E5 45%,#7C3AED 75%,#06B6D4 130%)",
        "brand-hero":
          "radial-gradient(600px 200px at 15% 0%, rgba(6,182,212,.25), transparent 60%), radial-gradient(700px 260px at 90% 10%, rgba(147,51,234,.28), transparent 60%), linear-gradient(160deg,#1E1B4B 0%,#312E81 55%,#4F46E5 100%)",
      },
      boxShadow: {
        zm: "0 10px 28px rgba(79,70,229,.28)",
        "zm-lg": "0 16px 40px rgba(49,46,129,.35)",
      },
    },
  },
  plugins: [],
};

export default config;
