/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      page: '#F9F5F0',
      card: '#FFFFFF',
      line: '#E5E1DD',
      'line-strong': '#C7C4C0',
      ink: '#111111',
      'ink-soft': '#5C5C5C',
      sand: '#E8E4DF',
      yellow: '#FFDF7C',
      'yellow-tint': '#FFF2CB',
      mint: '#BDE3D4',
      pink: '#FFB3BD',
      sky: '#B3D9FE',
      error: '#A1214B',
    },
    fontFamily: {
      sans: [
        'Nunito',
        'system-ui',
        '-apple-system',
        'BlinkMacSystemFont',
        '"Segoe UI"',
        'Roboto',
        '"Helvetica Neue"',
        'Arial',
        'sans-serif',
      ],
    },
    extend: {},
  },
  plugins: [],
};
