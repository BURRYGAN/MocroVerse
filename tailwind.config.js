/**
 * Theming: the surface + text palettes (ink, zinc, white, black) are driven by
 * CSS variables defined in src/index.css. Swapping `data-theme` on <html>
 * recolors the whole app. Brand neon colors stay literal in both themes.
 */
const v = (name) => `rgb(var(${name}) / <alpha-value>)`;

export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Orbitron', 'Rajdhani', 'Inter', 'sans-serif'],
        // "Gaming Bold" pairing from ui-ux-pro-max — Russo One for impact
        // headlines, Chakra Petch for techy body. Use on brand/hero surfaces.
        gaming: ['"Russo One"', 'Orbitron', 'Impact', 'sans-serif'],
        tech: ['"Chakra Petch"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        // Theme-aware surfaces.
        ink: {
          950: v('--ink-950'),
          900: v('--ink-900'),
          800: v('--ink-800'),
          700: v('--ink-700'),
          600: v('--ink-600'),
        },
        // Theme-aware neutral scale (text + secondary surfaces).
        zinc: {
          50: v('--zinc-50'),
          100: v('--zinc-100'),
          200: v('--zinc-200'),
          300: v('--zinc-300'),
          400: v('--zinc-400'),
          500: v('--zinc-500'),
          600: v('--zinc-600'),
          700: v('--zinc-700'),
          800: v('--zinc-800'),
          900: v('--zinc-900'),
          950: v('--zinc-950'),
        },
        // `white` / `black` flip too, so `text-white`, `border-white/10`,
        // `bg-black/40` etc. read as "max-contrast" / "overlay" in both themes.
        white: v('--c-white'),
        black: v('--c-black'),
        brand: {
          violet: '#7c3aed',
          fuchsia: '#d946ef',
          cyan: '#22d3ee',
          mint: '#34d399',
          amber: '#f59e0b',
          rose: '#fb7185',
        },
        // ui-ux-pro-max "MocroVerse" design system tokens — kept under their
        // own namespace so they don't collide with the existing brand scale.
        // Skill returned: primary #7C3AED, secondary #A78BFA, accent rose
        // #F43F5E, bg #0F0F23, muted #27273B, border #4C1D95.
        mv: {
          primary: '#7C3AED',
          secondary: '#A78BFA',
          accent: '#F43F5E',
          bg: '#0F0F23',
          muted: '#27273B',
          border: '#4C1D95',
        },
      },
      boxShadow: {
        glow: '0 0 30px rgba(124, 58, 237, 0.35)',
        'glow-cyan': '0 0 30px rgba(34, 211, 238, 0.30)',
        'inner-soft': 'inset 0 1px 0 rgba(255,255,255,0.05), inset 0 -1px 0 rgba(0,0,0,0.4)',
        // ui-ux-pro-max "Dimensional Layering" — elevation scale referenced
        // via CSS vars so the same utility class auto-switches per theme.
        // Dark variant: deeper drop shadows for the near-black canvas.
        // Light variant: soft slate shadows in 0.06–0.14 alpha range.
        // Definitions live in src/index.css under `:root, [data-theme='dark']`
        // and `[data-theme='light']`.
        'elev-1': 'var(--elev-1)',
        'elev-2': 'var(--elev-2)',
        'elev-3': 'var(--elev-3)',
        'elev-4': 'var(--elev-4)',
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
