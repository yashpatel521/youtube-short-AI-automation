/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Fira Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fira Code"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        mono: ['"Fira Code"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        darkBg: "#0F172A",
        primarySlate: "#1E293B",
        secondarySlate: "#334155",
        cardSurface: "#1B2336",
        mutedSurface: "#272F42",
        mutedText: "#94A3B8",
        borderSlate: "#475569",
        accentGreen: "#22C55E",
        glassBorder: "rgba(255, 255, 255, 0.14)",
      },
      boxShadow: {
        'glass-md': '0 8px 24px rgba(2, 6, 23, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
        'glass-lg': '0 20px 44px rgba(2, 6, 23, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
      },
    },
  },
  plugins: [],
}
