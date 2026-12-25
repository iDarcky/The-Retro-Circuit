/**
 * The page of this site the visitor was on before this one. `document.referrer` can't tell:
 * Next.js links change the page without loading a new one, so it stays what it was on arrival.
 * Kept in memory only and gone on a reload (then `document.referrer` is right again).
 */
let current: string | null = null;
let previous: string | null = null;

/** Called on every page change by components/analytics/PageMemory. */
export function rememberPage(path: string) {
    if (path === current) return;
    previous = current;
    current = path;
}

/** Null on the first page of a visit. Works whether or not this page has been remembered yet. */
export function previousPage(): string | null {
    return current === window.location.pathname ? previous : current;
}
