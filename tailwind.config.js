import plugin from 'tailwindcss/plugin';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      opacity: { 4: '0.04', 6: '0.06', 8: '0.08' },
      textColor: { gray: { 500: '#8b93a1', 600: '#7f8796', 700: '#717987' } },
      colors: {
        carbon: '#121212',
        surface: '#1E1E1E',
        gold: '#E5C07B',
        // D'aquí avall, només l'Admin
        garnet: { DEFAULT: '#C0392B', clar: '#EE6C56' },
        verd: '#4CC38A',
        ink: { 950: '#0D0B0B', 900: '#131010', 850: '#1A1616', 800: '#231D1C', 700: '#302827', 600: '#403634' },
        crema: '#F4EDE3',
        sorra: '#B5AB9F',
        pols: '#91877D',
        blau: '#8FB8DE',
        ratlla: 'rgba(244,237,227,0.10)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Sofia Sans Extra Condensed"', '"Arial Narrow"', 'sans-serif'],
        admin: ['"Sofia Sans"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        fadeIn: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } }
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
      }
    },
  },
  plugins: [
    // Mides de l'Admin. Com a variants i no com a `screens`, que desactivarien max-* i min-[…]
    plugin(({ addVariant }) => {
      addVariant('tel', '@media (min-width: 380px)');
      addVariant('mob', '@media (max-width: 767px)');
      addVariant('baix', '@media (min-width: 1024px) and (max-height: 820px)');
    }),
  ],
}
