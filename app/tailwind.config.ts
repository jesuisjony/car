import type { Config } from 'tailwindcss';
import nativewindPreset from 'nativewind/preset';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    '../packages/ui/src/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  darkMode: 'class',
  presets: [nativewindPreset],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#F4F7FB',
          100: '#E7EDF5',
          200: '#CCD7E5',
          300: '#9FAFC5',
          400: '#627894',
          500: '#314A67',
          600: '#14213D',
          700: '#101A30',
          800: '#0B1224',
          900: '#070C18',
          DEFAULT: '#14213D',
        },
        brand: {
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
        info: '#14213D',
        selection: '#3DA970',
        bg: '#FBF8F2',
        surface: '#FFFFFF',
        muted: '#F4F2EE',
        'bg-dark': '#1C1A24',
        'surface-dark': '#28253A',
        accent: '#ED7A3F',
      },
      fontSize: {
        display: [
          '2.25rem',
          {
            lineHeight: '1.15',
            letterSpacing: '-0.02em',
            fontWeight: '700',
          },
        ],
        title: [
          '1.75rem',
          {
            lineHeight: '1.25',
            fontWeight: '700',
          },
        ],
        heading: [
          '1.25rem',
          {
            lineHeight: '1.35',
            fontWeight: '600',
          },
        ],
        body: [
          '1rem',
          {
            lineHeight: '1.5',
            fontWeight: '400',
          },
        ],
        small: [
          '0.875rem',
          {
            lineHeight: '1.4',
            fontWeight: '500',
          },
        ],
        caption: [
          '0.75rem',
          {
            lineHeight: '1.35',
            letterSpacing: '0.02em',
            fontWeight: '500',
          },
        ],
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", 'Inter', 'system-ui', 'sans-serif'],
        display: ["'Plus Jakarta Sans'", 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '20px',
        '2xl': '24px',
        pill: '999px',
      },
      spacing: {
        screen: '24px',
        'screen-sm': '16px',
        section: '32px',
        'section-lg': '48px',
        stack: '16px',
        'stack-sm': '8px',
        'stack-lg': '24px',
        card: '16px',
        'card-lg': '20px',
        field: '12px',
        cluster: '8px',
      },
      boxShadow: {
        card: '0 4px 16px rgba(20, 33, 61, 0.06)',
        elevated: '0 8px 24px rgba(20, 33, 61, 0.10)',
        button: '0 4px 12px rgba(20, 33, 61, 0.25)',
      },
      backgroundImage: {
        'primary-gradient': 'linear-gradient(135deg, #314A67 0%, #14213D 100%)',
        'brand-gradient': 'linear-gradient(135deg, #A87FE0 0%, #6F58B5 100%)',
        'hero-gradient': 'linear-gradient(160deg, #F0E9FB 0%, #FFE9F4 50%, #FFF6F0 100%)',
        'peach-gradient': 'linear-gradient(135deg, #FFB37A 0%, #ED7A3F 100%)',
        'mint-gradient': 'linear-gradient(135deg, #82DAA9 0%, #3DA970 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
