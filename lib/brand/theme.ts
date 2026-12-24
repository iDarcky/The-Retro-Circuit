/* A brand's one-line tagline, shared by the brand index and brand pages. */

/** First sentence of the description: "The people's champion." */
export function brandTagline(description?: string | null): string | null {
    const d = (description ?? '').trim();
    if (!d) return null;
    const m = /^(.{3,90}?[.!?])(\s|$)/.exec(d);
    return m ? m[1] : null;
}
