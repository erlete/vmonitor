import { heroui } from '@heroui/theme';

/**
 * "Foundry" - industrial-brutalist-modern, light, restrained hazard theme.
 * Color is information: chroma only appears for severity / reachability / hazard.
 * Everything else is concrete, ink, and hairlines. Near-square corners (2px).
 */
/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    '../node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
    },
  },
  darkMode: 'class',
  plugins: [
    heroui({
      defaultTheme: 'light',
      layout: {
        radius: { small: '2px', medium: '2px', large: '3px' },
        borderWidth: { small: '1px', medium: '1px', large: '2px' },
      },
      themes: {
        light: {
          colors: {
            background: '#E9E7E0', // concrete
            foreground: '#18181B', // ink
            divider: '#CDCABF',
            focus: '#E4B23C', // hazard amber
            content1: { DEFAULT: '#F6F5F1', foreground: '#18181B' }, // paper
            content2: { DEFAULT: '#FFFFFF', foreground: '#18181B' }, // elevated
            content3: { DEFAULT: '#EFEDE6', foreground: '#18181B' },
            content4: { DEFAULT: '#E3E1D8', foreground: '#18181B' },
            default: { DEFAULT: '#D7D5CC', foreground: '#18181B' },
            // Hazard amber is the one brand chroma.
            primary: { DEFAULT: '#E4B23C', foreground: '#1B1B1E' },
            secondary: { DEFAULT: '#34566A', foreground: '#FFFFFF' }, // steel (sparingly)
            success: { DEFAULT: '#3F7A4F', foreground: '#FFFFFF' },
            warning: { DEFAULT: '#C65D1E', foreground: '#FFFFFF' }, // high
            danger: { DEFAULT: '#B11226', foreground: '#FFFFFF' }, // critical
          },
        },
      },
    }),
  ],
};

export default config;
