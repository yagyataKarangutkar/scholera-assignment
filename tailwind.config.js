/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      page: '#FAF8F4',
      card: '#FFFFFF',
      line: '#E4E0D8',
      'line-strong': '#CFCAC0',
      hover: '#F3EFE8',
      ink: '#1A1A1A',
      'ink-soft': '#5C5C5C',
      'focus-tint': '#E5F1F5',
      cobalt: '#2F6EDB',
      'cobalt-dark': '#2557B8',
      navy: '#232967',
      published: {
        bg: '#CDE8D3',
        text: '#14532D',
      },
      attention: {
        bg: '#FAE7A1',
        text: '#5C4400',
      },
      draft: {
        bg: '#EBD9B5',
        text: '#5A4513',
      },
      failed: {
        bg: '#F6CBDD',
        text: '#8C1D2F',
      },
      error: '#A32035',
      success: '#2F7D4F',
    },
    fontFamily: {
      sans: [
        'system-ui',
        '-apple-system',
        'BlinkMacSystemFont',
        '"Segoe UI"',
        'Roboto',
        '"Helvetica Neue"',
        'Arial',
        'sans-serif',
      ],
      serif: ['Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
    },
    extend: {},
  },
  plugins: [],
};
