/** @type {import('tailwindcss').Config} */
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#0F172A",
        foreground: "#F8FAFC",
        card: "#111827",
        "card-foreground": "#F8FAFC",
        muted: "#1E293B",
        "muted-foreground": "#CBD5E1",
        border: "#334155",
        primary: { DEFAULT: "#16A34A", foreground: "#000000" },
        secondary: { DEFAULT: "#22C55E", foreground: "#0F172A" },
        accent: { DEFAULT: "#DC2626", foreground: "#FFFFFF" },
        ring: "#16A34A",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 24px rgba(34,197,94,0.18)",
      },
    },
  },
  plugins: [],
};
