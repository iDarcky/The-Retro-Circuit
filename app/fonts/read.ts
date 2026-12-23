import localFont from 'next/font/local';

/* The reading font of the console page (owner, Dec 2026): Atkinson Hyperlegible Next, drawn
 * by the Braille Institute so letters and numbers are hard to mix up. In its own file, not
 * in ./index.ts, so only the pages that use it download it. OFL, licence alongside. */
export const atkinson = localFont({
  src: './AtkinsonHyperlegibleNext-Variable.woff2',
  weight: '200 800',
  display: 'swap',
  variable: '--font-read',
});
