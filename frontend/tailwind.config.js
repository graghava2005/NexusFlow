/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        nexus: {
          bg: '#0B1120',
          secondary: '#111827',
          card: '#172033',
          border: '#1F293D',
          hover: '#1E293B',
          accent: '#3B82F6',
          cyan: '#06B6D4',
          success: '#22C55E',
          warning: '#F59E0B',
          critical: '#EF4444',
          textMuted: '#94A3B8',
          textMain: '#F8FAFC',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      }
    },
  },
  plugins: [],
}
