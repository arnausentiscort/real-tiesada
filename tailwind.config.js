/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Portàtils baixos: l'Admin hi ha de cabre sense lliscar
      // Amb un `raw`, Tailwind desactiva max-* i min-[…]: aquí van amb nom
      screens: { baix: { raw: '(min-width: 1024px) and (max-height: 820px)' }, mob: { raw: '(max-width: 767px)' }, tel: { raw: '(min-width: 380px)' } },
      opacity: { 4: '0.04', 6: '0.06', 8: '0.08' },
      textColor: { gray: { 500: '#8b93a1', 600: '#7f8796', 700: '#717987' } },
      colors: {
        carbon: '#121212',
        surface: '#1E1E1E',
        // Els noms venen de la web fosca; els valors són a index.css: clars, i foscos dins de .fosc
        gold: v('gold'), empat: v('empat'), verd: v('verd'), garnet: { DEFAULT: '#C0392B', clar: v('garnet-clar') },
        ink: { 950: v('ink-950'), 900: v('ink-900'), 850: v('ink-850'), 800: v('ink-800'), 700: v('ink-700'), 600: v('ink-600') },
        crema: v('crema'), sorra: v('sorra'), pols: v('pols'), blau: v('blau'),
        ratlla: 'rgb(var(--ratlla))',
      },
      fontFamily: {
        sans: ['"Sofia Sans"', 'system-ui', 'sans-serif'],
        display: ['"Sofia Sans Extra Condensed"', '"Arial Narrow"', 'sans-serif'],
      },
      keyframes: {
        fadeIn: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } }
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
      }
    },
  },
  plugins: [],
}
