/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9ebff',
          200: '#bcdbff',
          300: '#8ec4ff',
          400: '#59a3ff',
          500: '#2d7ff9',
          600: '#1b60ee',
          700: '#144bdb',
          800: '#173eb1',
          900: '#19388b',
        },
        warm: {
          50: '#faf8f5',
          100: '#f3efe9',
          200: '#e7e0d6',
        },
      },
    },
  },
  plugins: [],
};
