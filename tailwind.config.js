/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Design system tokens (see app/globals.css and /design).
        surface: { page: 'var(--surface-page)', card: 'var(--surface-card)', raised: 'var(--surface-raised)' },
        line: { DEFAULT: 'var(--line)', strong: 'var(--line-strong)' },
        fg: { DEFAULT: 'var(--fg)', secondary: 'var(--fg-secondary)', muted: 'var(--fg-muted)' },
        page: { DEFAULT: 'var(--page)', 2: 'var(--page-2)', ink: 'var(--page-ink)' },
        status: { success: 'var(--status-success)', warning: 'var(--status-warning)', error: 'var(--status-error)' },
        // The public site's look (components/look/look.css); these only exist inside [data-look].
        band: { DEFAULT: 'var(--band)', ink: 'var(--band-ink)', soft: 'var(--band-soft)', line: 'var(--band-line)' },
        link: 'var(--link)',
        buy: { DEFAULT: 'var(--buy)', hover: 'var(--buy-hover)' },
        track: 'var(--track)',
        p1: { DEFAULT: 'var(--p1)', soft: 'var(--p1-soft)', line: 'var(--p1-line)', link: 'var(--p1-link)' },
        p2: { DEFAULT: 'var(--p2)', soft: 'var(--p2-soft)', line: 'var(--p2-line)', link: 'var(--p2-link)' },
        primary: 'var(--color-primary)',
        secondary: 'var(--color-secondary)',
        accent: 'var(--color-accent)',
        warning: 'var(--color-warning)',

        bg: {
          primary: 'var(--bg-primary)',
          secondary: 'var(--bg-secondary)',
          tertiary: 'var(--bg-tertiary)',
          card: 'var(--bg-card)',
          glass: 'var(--bg-glass)',
        },

        text: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
          inverse: 'var(--text-inverse)',
        },

        border: {
          subtle: 'var(--border-subtle)',
          normal: 'var(--border-normal)',
          strong: 'var(--border-strong)',
        }
      },
      fontSize: {
        // Design system type scale: 16px base, nothing under 12px.
        'ds-display': ['40px', { lineHeight: '1.25' }],
        'ds-display-sm': ['24px', { lineHeight: '1.3' }],
        'ds-title': ['16px', { lineHeight: '1.5' }],
        'ds-number': ['40px', { lineHeight: '1', fontWeight: '700', letterSpacing: '-0.02em' }],
        'ds-heading': ['20px', { lineHeight: '1.3', fontWeight: '600' }],
        'ds-body-lg': ['18px', { lineHeight: '1.55' }],
        'ds-body': ['16px', { lineHeight: '1.55' }],
        'ds-label': ['13px', { lineHeight: '1.4', fontWeight: '500' }],
        'ds-caption': ['12px', { lineHeight: '1.4' }],
      },
      fontFamily: {
        'sans': ['var(--font-sans)', 'sans-serif'],
        'pixel': ['var(--font-press-start)', 'cursive'],
        'mono': ['var(--font-mono)', 'monospace'],
        // The public site's reading font.
        'read': ['var(--font-read)', 'Verdana', 'sans-serif'],
        'tech': ['var(--font-share-tech)', 'monospace']
      },
      animation: {
        marquee: 'marquee 25s linear infinite',
        gradientShift: 'gradientShift 15s ease infinite',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        gradientShift: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        }
      }
    },
  },
  plugins: [],
}
