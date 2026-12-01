/** @type {import('tailwindcss').Config} */
// Design tokens del sistema. Los colores neutros salen de variables CSS (ver index.css):
// el panel admin usa el tema oscuro (por defecto) y el sitio público el tema claro (.tema-claro).
const variable = (nombre) => `rgb(var(--c-${nombre}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: variable('bg'),
        surface: {
          DEFAULT: variable('surface'),
          from: variable('surface'),
          to: variable('surface-to'),
          2: variable('surface-2'),
          3: variable('surface-3'), // hover de surface-2
        },
        border: 'var(--c-border)',
        primary: {
          DEFAULT: '#FF6A1A',
          from: '#FF7A2F',
          to: '#F05A14',
        },
        success: variable('success'),
        danger: variable('danger'),
        text: variable('text'),
        muted: variable('muted'),
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        kpi: ['2.25rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }], // 36px
        'kpi-lg': ['2.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }], // 40px
      },
      borderRadius: {
        '4xl': '2rem',
      },
      backgroundImage: {
        'surface-grad': 'linear-gradient(160deg, rgb(var(--c-surface)) 0%, rgb(var(--c-surface-to)) 100%)',
        'primary-grad': 'linear-gradient(135deg, #FF7A2F 0%, #F05A14 100%)',
        'promo-grad': 'linear-gradient(140deg, #FF8A45 0%, #F05A14 55%, #B93C08 100%)',
      },
      boxShadow: {
        card: 'var(--sombra-card)',
        primary: '0 10px 28px -8px rgba(240,90,20,0.55)',
        success: '0 0 22px rgba(94,230,168,0.45)',
        float: '0 20px 50px -12px rgba(0,0,0,0.8)',
      },
      transitionDuration: {
        DEFAULT: '180ms',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'sheet-up': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 200ms ease-out both',
        'sheet-up': 'sheet-up 260ms cubic-bezier(0.2, 0.8, 0.2, 1) both',
      },
    },
  },
  plugins: [],
};
