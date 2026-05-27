import type { Config } from 'tailwindcss';
import nativewindPreset from 'nativewind/preset';

import { tailwindColorExtensions } from '../packages/ui/src/theme/tokens';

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
      colors: tailwindColorExtensions,
      fontSize: {
        display: [
          '2.25rem',
          {
            lineHeight: '1.15',
            letterSpacing: '0',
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
    },
  },
  plugins: [],
};

export default config;
