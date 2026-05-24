/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'neon-cyan': '#00ffd5',
        'neon-magenta': '#ff00ff',
        'neon-blue': '#00bfff',
        'dark-purple': '#1a0a2e',
        'darker-purple': '#0f051a',
      },
      fontFamily: {
        'orbitron': ['Orbitron', 'sans-serif'],
        'jetbrains': ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'neon': '0 0 10px rgba(0, 255, 213), 0 0 20px rgba(0, 255, 213, 0.5)',
        'neon-magenta': '0 0 10px rgba(255, 0, 255), 0 0 20px rgba(255, 0, 255, 0.5)',
      },
    },
  },
  plugins: [],
}
