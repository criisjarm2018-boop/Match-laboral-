import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#101B35',
          50: '#F2F5FA',
          100: '#E2E8F4',
          200: '#C5D1E8',
          600: '#24355E',
          700: '#1B2A4D',
          800: '#142140',
          900: '#101B35',
          950: '#0A1224',
        },
        electric: {
          DEFAULT: '#2878FF',
          50: '#EEF4FF',
          100: '#D8E7FF',
          200: '#B5D1FF',
          400: '#5394FF',
          500: '#2878FF',
          600: '#1860DB',
          700: '#144CB0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 12px 32px -12px rgba(16, 27, 53, 0.14)',
        glow: '0 16px 40px -12px rgba(40, 120, 255, 0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
