/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        panel: "#0f172a",
        panelBorder: "#1f2937",
        accent: "#7c3aed",
      },
      boxShadow: {
        panel: "0 20px 30px rgba(2, 6, 23, 0.6)",
      },
    },
  },
  plugins: [],
};
