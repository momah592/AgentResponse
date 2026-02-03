/** @type {import('tailwindcss').Config} */
module.exports = {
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
      },
    },
  },
  plugins: [],
};
