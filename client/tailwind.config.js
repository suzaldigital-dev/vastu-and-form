/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        stone: {
          DEFAULT: '#F5F3EF',
          50: '#FBF9F5',
          100: '#F5F3EF',
          200: '#EBE6DE',
          300: '#D9D2C6',
          400: '#B3AA9D',
          500: '#8C8378',
        },
        ink: {
          DEFAULT: '#18181B',
          soft: '#34343A',
          muted: '#6B6862',
        },
        clay: {
          DEFAULT: '#A65E46',
          deep: '#874633',
          light: '#C9856C',
          wash: '#EFE3DC',
        },
        bronze: '#B45309',
        line: '#E5E0D8',
        cream: '#FBF9F5',
        forest: '#33413A',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        editorial: '0.22em',
        wide2: '0.32em',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      boxShadow: {
        editorial: '0 34px 70px -38px rgba(24, 24, 27, 0.35)',
        soft: '0 18px 48px -28px rgba(24, 24, 27, 0.28)',
      },
      maxWidth: {
        shell: '1480px',
      },
    },
  },
  plugins: [],
};
