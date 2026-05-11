import type { Config } from 'tailwindcss';
import nativewindPreset from 'nativewind/preset';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', '../packages/ui/src/**/*.{ts,tsx}'],
  presets: [nativewindPreset],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FAF7FE',
          100: '#F0E9FB',
          200: '#DCC9F6',
          300: '#C3A5EE',
          400: '#A87FE0',
          500: '#8B73CC',
          600: '#6F58B5',
          700: '#574694',
          800: '#3F3370',
          900: '#2A2150',
        },
        mint: {
          50: '#F0FBF6',
          100: '#DAF5E5',
          200: '#B0EAC8',
          300: '#82DAA9',
          400: '#5BC68B',
          500: '#3DA970',
          600: '#2E885A',
          700: '#226A46',
        },
        peach: {
          50: '#FFF6F0',
          100: '#FFEAD6',
          200: '#FFD0A8',
          300: '#FFB37A',
          400: '#FB9657',
          500: '#ED7A3F',
          600: '#C7613E',
        },
        cream: {
          50: '#FBF8F2',
          100: '#F6EFDD',
          200: '#EDE0BE',
        },
        gray: {
          50: '#FAFAF8',
          100: '#F4F2EE',
          200: '#E5E2DA',
          300: '#C9C4B8',
          400: '#A8A294',
          500: '#847D6E',
          600: '#635D52',
          700: '#423E37',
          800: '#292621',
          900: '#181613',
        },
        success: '#3DA970',
        warning: '#E8A93B',
        error: '#C75370',
        info: '#6F58B5',
        brand: {
          50: '#FAF7FE',
          100: '#F0E9FB',
          500: '#8B73CC',
          700: '#6F58B5',
          950: '#2A2150',
        },
        accent: '#ED7A3F',
      },
    },
  },
  plugins: [],
};

export default config;
