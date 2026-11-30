/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: "#FDFBF7",
          100: "#FAF7F2",
          200: "#F3EDE2",
          300: "#E7DFD0",
        },
        forest: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          600: "#166534",
          700: "#14532D",
          800: "#0F3F22",
          900: "#0A2E18",
        },
        charcoal: {
          500: "#6B665E",
          700: "#3D3A35",
          900: "#1C1917",
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Telugu"',
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      boxShadow: {
        soft: "0 2px 14px rgba(28, 25, 23, 0.05)",
        card: "0 6px 24px rgba(28, 25, 23, 0.06)",
      },
    },
  },
  plugins: [],
};
