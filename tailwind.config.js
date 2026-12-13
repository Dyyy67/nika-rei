/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { cocoa: '#3B2925', choc: '#5A3E36', blush: '#F3D5DC', rose: '#D9A6B2', cream: '#FFF8F0', beige: '#EADFD3', taupe: '#A58F85' },
      fontFamily: { display: ['"Cormorant Garamond"', 'serif'], body: ['"DM Sans"', 'system-ui', 'sans-serif'], hand: ['Caveat', 'cursive'] },
      boxShadow: { soft: '0 1px 2px rgba(59,41,37,.06), 0 8px 24px -12px rgba(59,41,37,.18)', lift: '0 20px 50px -20px rgba(59,41,37,.35)' },
      keyframes: {
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        rise: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
      },
      animation: { 'fade-in': 'fade-in .2s ease-out', 'spin-slow': 'spin-slow 5s linear infinite', rise: 'rise .5s ease-out both' },
    },
  },
  plugins: [],
};
