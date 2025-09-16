/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",   // 🔎 tells Tailwind to scan your React files
  ],
  darkMode: "class", // optional: enables dark mode via `class`
  theme: {
    extend: {},
  },
  plugins: [],
};

