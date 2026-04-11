/** @type {import('tailwindcss').Config} */
export default {
  // Synced with ThemeContext: `document.documentElement.classList.toggle('dark', …)`
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        solvit: {
          dark: '#0f172a',
          blue: '#1e40af',
          cyan: '#06b6d4',
          light: '#f0f9ff',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'float-soft': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        'pulse-ring': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(16, 185, 129, 0.35)' },
          '50%': { boxShadow: '0 0 0 12px rgba(16, 185, 129, 0)' },
        },
        'shimmer-bg': {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
        'scan-sweep': {
          '0%': { transform: 'translateY(-100%)', opacity: '0.3' },
          '50%': { opacity: '0.15' },
          '100%': { transform: 'translateY(100%)', opacity: '0.3' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.45s ease-out both',
        'float-soft': 'float-soft 5s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 2.2s ease-out infinite',
        'shimmer-bg': 'shimmer-bg 8s linear infinite',
        'scan-sweep': 'scan-sweep 2.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
