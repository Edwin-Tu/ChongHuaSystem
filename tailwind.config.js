/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        parchment: '#FAF8F5',
        cardbg: '#FFFFFF',
        sage: {
          50: '#F2F7F4',
          100: '#E0ECE5',
          200: '#C3D9CC',
          600: '#3B6E54',
          700: '#2E5A44',
          800: '#234635',
        },
        amber: {
          50: '#FDF9EE',
          100: '#F9EED2',
          200: '#F2DC9F',
          500: '#D97706',
          600: '#B8860B',
          700: '#966D08',
        },
        ink: {
          900: '#2C332E',
          600: '#5A635D',
          400: '#8E9891',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans TC"', 'sans-serif'],
        serif: ['"Noto Serif TC"', 'serif'],
      },
    },
  },
  plugins: [],
};
