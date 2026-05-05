/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0b3d91",
        secondary: "#1f2937",
        accent: "#facc15",
      },
      screens: {
        'xs': '375px',
      },
    },
  },
  plugins: [],
}
