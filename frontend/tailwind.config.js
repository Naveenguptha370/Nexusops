/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F8F7FA",
        surface: "#FFFFFF",
        subtle: "#F2F0F7",
        ink: {
          DEFAULT: "#18181B",
          secondary: "#52525B",
          muted: "#71717A",
        },
        border: {
          DEFAULT: "#E4E4E7",
          strong: "#D4D4D8",
        },
        lavender: {
          50: "#F5F3FF",
          100: "#EDE9FE",
          200: "#DDD6FE",
          300: "#C4B5FD",
          400: "#A78BFA",
          500: "#7C69EF",
          600: "#634EE2",
          700: "#513CC7",
        },
        status: {
          success: "#1F8A5B",
          "success-bg": "#ECFDF5",
          warning: "#B45309",
          "warning-bg": "#FFFBEB",
          danger: "#B91C1C",
          "danger-bg": "#FEF2F2",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Manrope", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgba(24, 24, 27, 0.04)",
        sm: "0 1px 3px 0 rgba(24, 24, 27, 0.06), 0 1px 2px -1px rgba(24, 24, 27, 0.04)",
      },
    },
  },
  plugins: [],
};
