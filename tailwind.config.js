/** Royal Blue + White theme tokens live here so every page stays consistent. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        royal: { DEFAULT: '#2455D6', dark: '#173B91', light: '#EAF1FF' },
        canvas: '#F6F8FF',
        ink: '#17233D',
        muted: '#718096',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      boxShadow: { soft: '0 4px 20px rgba(36, 85, 214, 0.08)' },
    },
  },
  plugins: [],
}
