/** Design tokens theo docs/05-ui-and-seed.md mục 2. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        clay: { 100: '#F3DFD5', 500: '#B4532A', 600: '#9A4522' },
        celadon: { 100: '#DCEBE6', 500: '#5E9C8B', 700: '#2F6B5C' },
        paper: { 50: '#FBF7F0', 100: '#F6EFE3', 200: '#EADFCB' },
        ink: { 600: '#5A4A3C', 900: '#2B2118' },
        gold: { 500: '#C9A227' },
        danger: { 600: '#B3261E' },
        success: { 600: '#2E7D32' },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
