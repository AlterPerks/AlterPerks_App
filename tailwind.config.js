/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#00A54F',
          light: '#E6F7EE',
        },
        dark: '#1D1D1B',
        gold: '#FFD700',
        error: '#EF4444',
        warning: '#F59E0B',
        crowding: {
          low: '#10B981',
          medium: '#F59E0B',
          high: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['System'],
      },
    },
  },
  plugins: [],
};
