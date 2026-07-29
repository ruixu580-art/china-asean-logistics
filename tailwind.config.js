/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          900: "#1e40af",
          700: "#2563eb",
          500: "#3b82f6",
          100: "#dbeafe",
        },
      },
    },
  },
  plugins: [],
};
