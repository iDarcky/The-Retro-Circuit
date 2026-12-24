import localFont from 'next/font/local';

/* Self-hosted fonts (OFL, licences alongside).
 *
 * These used to come from next/font/google, which downloads the files from Google at
 * build time. When that download failed, the whole Vercel build failed and needed a
 * manual redeploy. Shipping the files in the repo removes that dependency; the CSS
 * variable names are unchanged, so nothing else in the app changes.
 *
 * Geist and Geist Mono are the variable fonts from the `geist` package, cut down to the
 * Latin range Google served before (pyftsubset), so the download size stays the same.
 * `display: 'swap'` keeps text visible while a font loads. */

export const pressStart = localFont({
  src: './PressStart2P-Regular-latin.woff2',
  weight: '400',
  display: 'swap',
  variable: '--font-press-start',
});

/* The reading font of every public page (owner, Dec 2026): Atkinson Hyperlegible Next, drawn by
 * the Braille Institute so letters and numbers are hard to mix up. */
export const atkinson = localFont({
  src: './AtkinsonHyperlegibleNext-Variable.woff2',
  weight: '200 800',
  display: 'swap',
  variable: '--font-read',
});

// Geist and Geist Mono: the site header, the admin and the awards slides.
export const geist = localFont({
  src: './Geist-Variable.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-sans',
});

export const geistMono = localFont({
  src: './GeistMono-Variable.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-mono',
});

// Still in use via the `font-tech` utility (SpecField, RetroStatusBar).
export const shareTechMono = localFont({
  src: './ShareTechMono-Regular-latin.woff2',
  weight: '400',
  display: 'swap',
  preload: false,
  variable: '--font-share-tech',
});
