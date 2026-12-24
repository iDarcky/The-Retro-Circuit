/* Class strings of the public site's look, for places that cannot use a component from here
 * (a `Link`, a shop button, a client component). Colours are tokens from look.css. */

/** Page column of detail pages and most others. */
export const COLUMN = 'max-w-[1120px] mx-auto px-5 lg:px-10';
/** Lists with a filter panel beside them. */
export const WIDE = 'max-w-[1360px] mx-auto px-5 lg:px-10';

/** Text of a page root: the reading font at 18px. */
export const READ = 'font-read text-[18px] leading-[1.55] lg:leading-[1.6] tracking-normal';

export const h1 = 'font-extrabold leading-[1.02] tracking-[-0.03em] text-balance break-words';
export const h2 = 'text-[32px] lg:text-[34px] leading-[1.15] font-extrabold tracking-[-0.01em] text-fg';
export const h3 = 'text-[22px] leading-[1.25] font-bold text-fg';

/** Long titles get smaller letters, so they stay on two or three lines. */
export const titleSize = (title: string) => (
    title.length <= 18 ? 'text-[44px] lg:text-[62px] xl:text-[76px]'
        : title.length <= 26 ? 'text-[40px] lg:text-[54px] xl:text-[62px]'
            : title.length <= 44 ? 'text-[34px] lg:text-[44px] xl:text-[50px]'
                : 'text-[31px] lg:text-[40px] xl:text-[44px]'
);

/** Links in running text. On the coloured band they take the band's ink. */
export const inlineLink = 'text-link underline underline-offset-4 decoration-1 hover:text-fg hover:decoration-2';
export const bandLink = 'text-band-ink underline underline-offset-4 decoration-1 hover:decoration-2';
export const crumb = 'inline-block py-[9px] text-band-soft underline underline-offset-4 decoration-1 hover:text-band-ink hover:decoration-2';

/** Buttons. `main` is violet everywhere; `line` is the quiet one; the `band` pair sits on colour. */
const base = 'inline-flex items-center justify-center gap-2.5 min-h-[52px] px-6 py-2.5 text-[18px] leading-[1.25] text-center transition-colors disabled:opacity-50 disabled:pointer-events-none';
export const button = {
    main: `${base} bg-buy hover:bg-buy-hover text-white font-bold`,
    line: `${base} border-2 border-line hover:border-fg-secondary text-fg font-semibold`,
    band: `${base} bg-band-ink hover:bg-band-soft text-band font-bold`,
    bandLine: `${base} border-2 border-band-ink text-band-ink hover:bg-band-ink hover:text-band font-bold`,
} as const;

/** Text boxes and the button of a list. */
export const field = 'w-full h-[52px] px-4 bg-surface-page border-2 border-line text-[18px] text-fg placeholder:text-fg-secondary hover:border-line-strong focus:border-link transition-colors';

/** Keeps "USB-C", "Wi-Fi" and "PSP-1000" on one line: no break after a hyphen. */
export const whole = (s: string) => s.replace(/-(?=\w)/g, '-\u2060');
