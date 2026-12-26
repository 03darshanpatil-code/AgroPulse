/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#166534',
          50: '#F0F7F1',
          100: '#DCEEDF',
          200: '#BBDDC1',
          300: '#8AC297',
          400: '#4E9D63',
          500: '#2A7D45',
          600: '#166534',
          700: '#14572D',
          800: '#114525',
          900: '#0D361D',
        },
        secondary: '#15803D',
        accent: {
          DEFAULT: '#84CC16',
          light: '#ECFCCB',
          dark: '#4D7C0F',
        },
        surface: '#F8FAF7',
        ink: '#172B1F',
        muted: '#64748B',
        line: '#E2E8F0',
        cream: '#FBFDF8',
      },
      fontFamily: {
        sans: [
          '"DM Sans"',
          '"Noto Sans Kannada"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Telugu"',
          '"Noto Sans Tamil"',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(23, 43, 31, 0.04), 0 8px 24px -12px rgba(23, 43, 31, 0.12)',
        card: '0 1px 3px rgba(23, 43, 31, 0.05), 0 16px 40px -24px rgba(23, 43, 31, 0.18)',
        lift: '0 20px 50px -20px rgba(22, 101, 52, 0.28)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        'pulse-soft': 'pulse-soft 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
