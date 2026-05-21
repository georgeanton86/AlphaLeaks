/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0a0b0f',
          card: '#12141a',
          elevated: '#1a1d26',
        },
        border: {
          DEFAULT: '#1e2128',
          light: '#2a2f3a',
        },
        accent: {
          green: '#00d084',
          red: '#ff4757',
          blue: '#4facfe',
          yellow: '#ffd32a',
          purple: '#a29bfe',
        },
        text: {
          primary: '#e8eaf0',
          secondary: '#8b929e',
          muted: '#555d6b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in': 'fadeIn 0.4s ease-out',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0, 208, 132, 0.3)' },
          '100%': { boxShadow: '0 0 20px rgba(0, 208, 132, 0.7), 0 0 40px rgba(0, 208, 132, 0.3)' },
        },
        slideIn: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'card-gradient': 'linear-gradient(135deg, #12141a 0%, #1a1d26 100%)',
        'green-glow': 'linear-gradient(135deg, rgba(0, 208, 132, 0.1) 0%, transparent 60%)',
        'red-glow': 'linear-gradient(135deg, rgba(255, 71, 87, 0.1) 0%, transparent 60%)',
        'blue-glow': 'linear-gradient(135deg, rgba(79, 172, 254, 0.1) 0%, transparent 60%)',
      },
    },
  },
  plugins: [],
}
