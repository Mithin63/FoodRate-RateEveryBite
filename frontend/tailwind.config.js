/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FFFDF9',
          100: '#FDF7EE',
          200: '#F8ECDA',
          300: '#F0D9B5',
        },
        espresso: {
          700: '#4A3426',
          800: '#332218',
          900: '#21150E',
          950: '#140C07',
        },
        saffron: {
          50: '#FFF5EB',
          100: '#FFE6CC',
          200: '#FFC894',
          300: '#FFA454',
          400: '#FF7E24',
          500: '#EA580C',
          600: '#C2410C',
          700: '#9A3412',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
      },
      boxShadow: {
        warm: '0 10px 30px -10px rgba(74, 52, 38, 0.12)',
        'warm-lg': '0 20px 45px -15px rgba(74, 52, 38, 0.18)',
      },
    },
  },
  plugins: [],
};
