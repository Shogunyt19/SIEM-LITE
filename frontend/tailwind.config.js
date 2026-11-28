/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        siem: {
          bg: '#0a0e1a',
          surface: '#111827',
          border: '#1f2937',
          accent: '#3b82f6',
          danger: '#ef4444',
          warning: '#f59e0b',
          success: '#10b981',
          muted: '#6b7280',
        }
      },
      fontFamily: { mono: ['JetBrains Mono', 'monospace'] },
    }
  },
  plugins: [],
}
