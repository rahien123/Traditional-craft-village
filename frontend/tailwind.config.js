/** Design tokens theo docs/05-ui-and-seed.md mục 2. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        clay: { 100: '#FFE7DB', 500: '#CC4A1D', 600: '#A83A14' },
        celadon: { 100: '#D9F3EA', 500: '#3DB395', 700: '#147A62' },
        paper: { 50: '#FCFDFF', 100: '#F3F7FC', 200: '#DCE6F2' },
        ink: { 600: '#4C5B75', 900: '#1B2A4A' },
        lam: { 100: '#E4EFFF', 500: '#4C8BEB', 700: '#1D5BBF', 900: '#17489B' },
        gold: { 500: '#F5B52E' },
        danger: { 600: '#B3261E' },
        success: { 600: '#2E7D32' },
      },
      fontFamily: {
        display: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
