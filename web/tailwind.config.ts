import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        jakarta: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#0b132b',
        coral: '#f26419',
        sand: '#f3f1ea',
        mint: '#4c956c',
      },
    },
  },
  plugins: [],
};

export default config;
