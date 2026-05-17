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
          50: '#FAF9F5',
          100: '#F1EFE7',
          200: '#E5E3D9',
          300: '#D6D2C8',
          400: '#8A8A8A',
          500: '#555555',
          600: '#1C1C1C',
          700: '#111111',
          800: '#111111',
          900: '#0B0B0B',
          DEFAULT: '#111111',
        },
        accent: {
          50: '#FCFDEB',
          100: '#F7F9C7',
          200: '#ECF39E',
          300: '#DDEB6F',
          700: '#55610E',
          DEFAULT: '#ECF39E',
        },
        brand: {
          50: '#FCFDEB',
          100: '#F7F9C7',
          200: '#ECF39E',
          300: '#DDEB6F',
          400: '#CAD951',
          500: '#A9BA2F',
          600: '#7B8A1E',
          700: '#55610E',
          800: '#343B07',
          900: '#1E2203',
        },
        mint: {
          50: '#FCFDEB',
          100: '#F7F9C7',
          200: '#ECF39E',
          300: '#DDEB6F',
          400: '#CAD951',
          500: '#A9BA2F',
          600: '#7B8A1E',
          700: '#55610E',
        },
        peach: {
          50: '#FAF9F5',
          100: '#F1EFE7',
          200: '#E5E3D9',
          300: '#D6D2C8',
          400: '#8A8A8A',
          500: '#555555',
          600: '#3A3A3A',
        },
        cream: {
          50: '#F8F6F0',
          100: '#F1EFE7',
          200: '#E5E3D9',
        },
        gray: {
          50: '#FAF9F5',
          100: '#F1EFE7',
          200: '#E5E3D9',
          300: '#D6D2C8',
          400: '#8A8A8A',
          500: '#8A8A8A',
          600: '#555555',
          700: '#3A3A3A',
          800: '#1C1C1C',
          900: '#111111',
        },
        success: '#55610E',
        warning: '#8A6A18',
        error: '#A13D3D',
        info: '#555555',
        selection: '#111111',
        bg: '#F8F6F0',
        surface: '#FFFFFF',
        muted: '#F1EFE7',
        'bg-dark': '#151512',
        'surface-dark': '#20201C',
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
        card: '0 4px 16px rgba(17, 17, 17, 0.05)',
        elevated: '0 10px 28px rgba(17, 17, 17, 0.08)',
        button: '0 4px 12px rgba(17, 17, 17, 0.18)',
      },
      backgroundImage: {
        'primary-gradient': 'linear-gradient(135deg, #1C1C1C 0%, #111111 100%)',
        'brand-gradient': 'linear-gradient(135deg, #F7F9C7 0%, #ECF39E 100%)',
        'hero-gradient': 'linear-gradient(160deg, #F8F6F0 0%, #FCFDEB 100%)',
        'peach-gradient': 'linear-gradient(135deg, #F1EFE7 0%, #E5E3D9 100%)',
        'mint-gradient': 'linear-gradient(135deg, #F7F9C7 0%, #ECF39E 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
