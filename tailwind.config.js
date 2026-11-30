/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        cruoto: {
          bg: 'var(--bg)',
          surf: 'var(--surf)',
          elev: 'var(--elev)',
          tx: 'var(--tx)',
          tx2: 'var(--tx2)',
          ac: 'var(--ac)',
          acfg: 'var(--acfg)',
          ac2: 'var(--ac2)',
          ok: 'var(--ok)',
          bad: 'var(--bad)',
          warn: 'var(--warn)',
          sheet: 'var(--sheet)',
          navbg: 'var(--navbg)',
          navact: 'var(--navact)',
          navactfg: 'var(--navactfg)',
          t1: 'var(--t1)',
          t2: 'var(--t2)',
          t3: 'var(--t3)',
          coral: 'var(--coral)',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shimmer: 'sh 1.6s linear infinite',
      },
      keyframes: {
        sh: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
