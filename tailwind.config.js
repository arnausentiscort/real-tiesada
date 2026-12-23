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
        garnet: '#C0392B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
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
