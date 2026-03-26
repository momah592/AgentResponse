/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class', // ← enables dark: variants when 'dark' class is on <html>
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#003A70",
          dark: "#002850",
        },
        accent: "#ED1C24",
        'brand-blue': '#255BE3',
        'brand-bg': '#F5F6FA',
        'nav-active-bg': '#EEF2FF',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
    },
  },
  plugins: [],
};