/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: 'rgb(var(--c-navy) / <alpha-value>)',
        sky: 'rgb(var(--c-sky) / <alpha-value>)',
        soft: 'rgb(var(--c-soft) / <alpha-value>)',
        ice: 'rgb(var(--c-ice) / <alpha-value>)',
        peach: 'rgb(var(--c-peach) / <alpha-value>)',
        gold: 'rgb(var(--c-gold) / <alpha-value>)',
        silver: 'rgb(var(--c-silver) / <alpha-value>)',
        success: 'rgb(var(--c-success) / <alpha-value>)',
      },
      fontFamily: {
        head: ['Inter', '"IBM Plex Sans Thai"', 'sans-serif'],
        body: ['"IBM Plex Sans Thai"', 'Inter', 'sans-serif'],
      },
      borderRadius: { xl2: '1.25rem' },
      boxShadow: {
        card: '0 2px 10px -2px rgb(30 49 86 / 0.08)',
        lift: '0 18px 36px -12px rgb(30 49 86 / 0.28)',
      },
    },
  },
  plugins: [],
};
