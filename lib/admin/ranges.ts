/* Days and periods for the admin charts. Days are UTC, written YYYY-MM-DD, so they compare as text. */

/** GoatCounter started counting this day (PR #325). */
export const COUNTING_SINCE = '2026-11-22';
/** How many days back a page's day-by-day numbers are loaded; older ones only count in "All time". */
export const DETAIL_DAYS = 90;

const DAY = 86_400_000;
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const dayCount = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY) + 1;
export function daysBetween(from: string, to: string): string[] {
    const n = dayCount(from, to);
    return n > 0 ? Array.from({ length: n }, (_, i) => addDays(from, i)) : [];
}

export type RangeKind = '7' | '30' | 'all' | 'pick';
export interface Range { kind: RangeKind; from: string; to: string }

/** A range ending today, or the picked days (put in order and kept inside what is loaded). */
export function makeRange(kind: RangeKind, today: string, from?: string | null, to?: string | null): Range {
    if (kind === '7' || kind === '30') return { kind, from: addDays(today, 1 - Number(kind)), to: today };
    if (kind === 'all') return { kind, from: COUNTING_SINCE, to: today };
    const min = addDays(today, 1 - DETAIL_DAYS);
    const fit = (d: string | null | undefined, other: string) => {
        const v = d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) ? d : other;
        return v < min ? min : v > today ? today : v;
    };
    const a = fit(from, addDays(today, -13)), b = fit(to, today);
    return a <= b ? { kind, from: a, to: b } : { kind, from: b, to: a };
}

/** The same number of days just before it. None for all time. */
export function rangeBefore(r: Range): Range | null {
    if (r.kind === 'all') return null;
    const n = dayCount(r.from, r.to);
    return { kind: 'pick', from: addDays(r.from, -n), to: addDays(r.from, -1) };
}

const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
export const shortDay = (d: string) => fmt(d, { day: 'numeric', month: 'short' });
export const longDay = (d: string) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long' });
export const monthName = (m: string) => fmt(`${m}-01`, { month: 'long' });

/** "last 7 days", "all time", "3 Dec to 9 Dec". */
export const rangeWords = (r: Range) =>
    r.kind === 'all' ? 'since 22 November' : r.kind === 'pick'
        ? (r.from === r.to ? shortDay(r.from) : `${shortDay(r.from)} to ${shortDay(r.to)}`)
        : `last ${r.kind} days`;

/** What a period is compared with, for "▲ 8% on the 7 days before". */
export const beforeWords = (r: Range) => {
    const n = dayCount(r.from, r.to);
    return n === 1 ? 'the day before' : `the ${n} days before`;
};
