export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Orbitron', 'Rajdhani', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          950: '#05070d',
          900: '#0a0d16',
          800: '#11151f',
          700: '#1a1f2e',
          600: '#252b3d',
        },
        brand: {
          violet: '#7c3aed',
          fuchsia: '#d946ef',
          cyan: '#22d3ee',
          mint: '#34d399',
          amber: '#f59e0b',
          rose: '#fb7185',
        },
      },
      boxShadow: {
        glow: '0 0 30px rgba(124, 58, 237, 0.35)',
        'glow-cyan': '0 0 30px rgba(34, 211, 238, 0.30)',
        'inner-soft': 'inset 0 1px 0 rgba(255,255,255,0.05), inset 0 -1px 0 rgba(0,0,0,0.4)',
      },
      backgroundImage: {
        'grid-faint':
          'linear-gradient(rgba(124,58,237,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.06) 1px, transparent 1px)',
        'brand-gradient':
          'linear-gradient(135deg, #7c3aed 0%, #d946ef 50%, #22d3ee 100%)',
      },
      backgroundSize: {
        'grid-32': '32px 32px',
      },
      keyframes: {
        'pulse-soft': {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.5 },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        shimmer: 'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
}
