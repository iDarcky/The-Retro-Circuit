/** Opening times are announced in UK time (owner, 21 Dec 2026). */
export const OPENING_ZONE = 'Europe/London';

const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: OPENING_ZONE });
const TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: OPENING_ZONE });

/** e.g. "Wednesday 23 December at 18:00, UK time" */
export function openingText(opensAt: string): string {
    const at = Date.parse(opensAt);
    return `${DAY.format(at)} at ${TIME.format(at)}, UK time`;
}
