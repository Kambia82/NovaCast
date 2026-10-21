/** @type {import('tailwindcss').Config} */

// NovaCast design tokens. Values live in src/index.css as RGB channels so
// every token supports Tailwind opacity modifiers (e.g. `bg-nc-lime/10`).
// Components use these names — never raw hex — so the palette changes in one place.
const token = (name) => `rgb(var(--nc-${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        nc: {
          bg: token('bg'),
          surface: token('surface'),
          'surface-2': token('surface-2'),
          'surface-3': token('surface-3'),
          border: token('border'),
          'border-strong': token('border-strong'),
          text: token('text'),
          'text-2': token('text-2'),
          muted: token('muted'),
          faint: token('faint'),
          lime: token('lime'),
          'lime-ink': token('lime-ink'),
          sky: token('sky'),
          amber: token('amber'),
          danger: token('danger'),
          water: token('water'),
        },
      },
      borderRadius: {
        card: '18px',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
