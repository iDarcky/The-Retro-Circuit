/* What the admin dashboards count, and how. Types and pure functions only, shared by the server
 * loaders (app/actions/admin-stats.ts) and the pages, which do their own counting so that
 * switching dates or picking a day needs no round trip. */

import { addDays, daysBetween, type Range } from './ranges';

/* ---------- what the server sends ---------- */

/** One page of the site: visitors since 22 November, and per day for the last 90 days. */
export interface TrafficPage { path: string; title: string; total: number; days: Record<string, number> }
export interface TrafficDay { day: string; visits: number; refs: [string, number][] }
export interface Traffic {
    pages: TrafficPage[];
    days: TrafficDay[];
    /** When the copy was last complete. Null before the first one. */
    syncedAt: string | null;
    /** More than an hour old, or never finished. */
    stale: boolean;
    hasKey: boolean;
    error: string | null;
}

/** Just enough of the copy to say how fresh it is. */
export type Freshness = Pick<Traffic, 'hasKey' | 'stale' | 'syncedAt'>;

export interface Click {
    at: string; day: string; shop: string; button: string; name: string; slug: string | null;
    from: string; device: string | null; via: string | null; price: number | null;
}
/** `visit` events of one day: one per browser per day. */
export interface VisitDay {
    day: string; people: number; back: number; week: number;
    /** "5-18" (Friday, 18:00 in Bucharest) to people. */
    slots: Record<string, number>;
    devices: Record<string, number>;
    landing: Record<string, number>;
}
/** One written page on one day, from the `read` events. */
export interface ReadDay {
    day: string; path: string; opens: number; half: number; done: number; secs: number; timed: number;
    /** How many got to 0%, 10%, ... 90% and the end. */
    curve: number[];
    to_shop: number; to_console: number; to_article: number; to_page: number;
}
export interface SiteEvent { day: string; name: string; props: Record<string, any>; device: string | null; /** Random per-tab id: ties one visit together. */ tab?: string | null }
export interface Earning { month: string; shop: 'amazon' | 'aliexpress'; amount: number }

export interface GoogleReport {
    from: string; to: string; madeOn: string;
    clicks: number; shown: number; position: number; beforeLabel?: string;
    inGoogle: number; checked: number; inGoogleBefore?: number; inGoogleBeforeOn?: string;
    months: [string, number][];
    pages: { path: string; shown: number; rate: number; position: number }[];
    index: [string, number][];
    /** Console addresses missing from Google, by reason. */
    missing: { unknown: string[]; thin: string[]; waiting: string[] };
    versus: { pairs: [string, number][]; searches: number; shown: number; clicks: number };
}

/** A console as every list in the admin sees it. */
export interface CatalogueRow {
    id: string; name: string; slug: string; brand: string | null; brandId: string | null;
    status: 'draft' | 'review' | 'published' | 'archived';
    release: string; image: string | null;
    /** The earliest release date of its variants. */
    firstRelease: string | null;
    updatedAt: string | null; checkedAt: string | null;
    hasPhoto: boolean; hasPrice: boolean; hasVariant: boolean;
    hasAmazon: boolean; hasAliExpress: boolean; notOnAmazon: boolean; notOnAliExpress: boolean;
}

/** An article, a buying guide or an awards page. */
export type WrittenKind = 'article' | 'guide' | 'awards';
export interface WrittenPage { path: string; title: string; kind: WrittenKind; draft: boolean; date: string | null; edited: string | null; label: string }

export interface AdminStats {
    today: string;
    traffic: Traffic | null;
    clicks: Click[];
    visits: VisitDay[];
    reading: ReadDay[];
    earnings: Earning[];
    google: GoogleReport | null;
    written: WrittenPage[];
}

/* ---------- goals (owner, 2026-12-25) ---------- */

export const GOALS = { visitorsAMonth: 5000, consolesLive: 150, consolesChecked: 20, googleClicks: 500 };

/* ---------- consoles ---------- */

export const fullName = (c: { name: string; brand: string | null }) =>
    c.brand && !c.name.toLowerCase().startsWith(c.brand.toLowerCase()) ? `${c.brand} ${c.name}` : c.name;
export const consolePath = (slug: string) => `/consoles/${slug}`;

/** Discontinued, or marked as not sold on both shops: no buy link is needed. */
export const needsNoLink = (c: CatalogueRow) => c.release === 'discontinued' || (c.notOnAmazon && c.notOnAliExpress);
export const lacksLink = (c: CatalogueRow) => !needsNoLink(c) && !c.hasAmazon && !c.hasAliExpress;

/** What keeps a console from being done. Done = photo, price, a buy link (if sold) and the owner's own check. */
export function missingFor(c: CatalogueRow): string[] {
    const out: string[] = [];
    if (!c.hasPhoto) out.push('Photo');
    if (!c.hasVariant) out.push('Variant');
    else if (!c.hasPrice) out.push('Price');
    if (c.status === 'published' && lacksLink(c)) out.push('Buy link');
    return out;
}

/** Not live yet and still worth working on: a draft or one in review. */
export const inBacklog = (c: CatalogueRow) => c.status === 'draft' || c.status === 'review';
export const readyToPublish = (c: CatalogueRow) => inBacklog(c) && !missingFor(c).length;
/** Still marked upcoming although its release date has passed. */
export const releasePassed = (c: CatalogueRow, today: string) => c.release === 'upcoming' && !!c.firstRelease && c.firstRelease <= today;

export type DoneState = 'done' | 'check' | 'link' | 'fields';
export function doneState(c: CatalogueRow): DoneState {
    const m = missingFor(c);
    if (m.some(x => x !== 'Buy link')) return 'fields';
    if (m.length) return 'link';
    return c.checkedAt ? 'done' : 'check';
}
export function doneWords(c: CatalogueRow): string {
    const s = doneState(c);
    if (s === 'done') return 'Done';
    if (s === 'check') return 'Only needs your check';
    const what = missingFor(c).map((x, i) => (i ? x.toLowerCase() : x === 'Buy link' ? 'a buy link' : `a ${x.toLowerCase()}`)).join(' and ');
    return `Needs ${what}${c.checkedAt ? '' : ' and your check'}`;
}

/* ---------- counting ---------- */

const within = (day: string, r: Range) => day >= r.from && day <= r.to;
export const inRange = <T extends { day: string }>(rows: T[], r: Range | null): T[] => (r ? rows.filter(x => within(x.day, r)) : []);

export const pageVisitors = (p: TrafficPage | undefined, r: Range | null): number => {
    if (!p || !r) return 0;
    if (r.kind === 'all') return p.total;
    let n = 0;
    for (const d in p.days) if (d >= r.from && d <= r.to) n += p.days[d];
    return n;
};
export const siteVisits = (t: Traffic | null, r: Range | null) => (t && r ? inRange(t.days, r).reduce((a, d) => a + d.visits, 0) : 0);

export const tally = <T>(rows: T[], key: (r: T) => string | null | undefined): Map<string, number> => {
    const m = new Map<string, number>();
    for (const r of rows) { const k = key(r); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
    return m;
};
export const addTo = (m: Map<string, number>, k: string | null | undefined, n = 1) => { if (k) m.set(k, (m.get(k) ?? 0) + n); };
export const topOf = (m: Map<string, number>, n = 10): [string, number][] => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);

/** The days a chart draws for a range: all of them, or since counting began for all time. */
export const chartDays = (r: Range) => daysBetween(r.from, r.to);

/** Two weeks of a page's visitors, for the little trend lines. */
export const trendOf = (p: TrafficPage | undefined, today: string, n = 14): number[] =>
    Array.from({ length: n }, (_, i) => p?.days[addDays(today, i - n + 1)] ?? 0);

/** Rows ranked by a number; ties keep the list's own order. Zero has no rank. */
export function rankBy<T>(rows: T[], value: (r: T) => number, id: (r: T) => string): Map<string, number> {
    const out = new Map<string, number>();
    rows.map(r => [id(r), value(r)] as const).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).forEach(([k], i) => out.set(k, i + 1));
    return out;
}

/* ---------- where visitors come from ---------- */

const SOURCES: [RegExp, string][] = [
    [/^$|unknown|direct/i, 'Typed, bookmarked or hidden'],
    [/google/i, 'Google'], [/duckduckgo/i, 'DuckDuckGo'], [/bing/i, 'Bing'], [/yahoo/i, 'Yahoo'], [/ecosia/i, 'Ecosia'], [/brave/i, 'Brave'], [/yandex/i, 'Yandex'],
    [/chatgpt|openai/i, 'ChatGPT'], [/perplexity/i, 'Perplexity'], [/gemini/i, 'Gemini'], [/claude\.ai/i, 'Claude'], [/copilot/i, 'Copilot'],
    [/threads/i, 'Threads'], [/reddit/i, 'Reddit'], [/instagram/i, 'Instagram'], [/facebook|^fb/i, 'Facebook'], [/^t\.co$|twitter|^x\.com/i, 'X'], [/youtu/i, 'YouTube'], [/discord/i, 'Discord'],
    [/theretrocircuit/i, 'Another page here'],
];
export const sourceName = (raw: string) => SOURCES.find(([re]) => re.test(raw))?.[1] ?? raw.replace(/^www\./, '');
export function sourcesIn(t: Traffic | null, r: Range): Map<string, number> {
    const m = new Map<string, number>();
    if (t) for (const d of inRange(t.days, r)) for (const [name, n] of d.refs) addTo(m, sourceName(name), n);
    return m;
}

/* ---------- articles ---------- */

export interface ReadingSum { opens: number; half: number; done: number; secs: number; timed: number; curve: number[]; next: [string, number][] }
export interface WrittenRow extends WrittenPage, ReadingSum {
    /** People who opened it: GoatCounter's count, or our own where that is higher. */
    opened: number; openedBefore: number; buys: number;
}

const EMPTY_CURVE = () => Array.from({ length: 11 }, () => 0);
export function sumReading(rows: ReadDay[]): ReadingSum {
    const s = { opens: 0, half: 0, done: 0, secs: 0, timed: 0, curve: EMPTY_CURVE(), shop: 0, console: 0, article: 0, page: 0 };
    for (const r of rows) {
        s.opens += r.opens; s.half += r.half; s.done += r.done; s.secs += r.secs; s.timed += r.timed;
        r.curve.forEach((n, i) => { s.curve[i] += n; });
        s.shop += r.to_shop; s.console += r.to_console; s.article += r.to_article; s.page += r.to_page;
    }
    const left = Math.max(0, s.opens - s.shop - s.console - s.article - s.page);
    const next: [string, number][] = [['Opened a console page', s.console], ['Clicked a shop', s.shop], ['Opened another article', s.article], ['Went somewhere else here', s.page], ['Left the site', left]];
    return { opens: s.opens, half: s.half, done: s.done, secs: s.secs, timed: s.timed, curve: s.curve, next: next.filter(x => x[1]).sort((a, b) => b[1] - a[1]) };
}

const daysOfPage = (stats: AdminStats, path: string, r: Range) => {
    const page = stats.traffic?.pages.find(p => p.path === path);
    const reads = new Map(stats.reading.filter(x => x.path === path && within(x.day, r)).map(x => [x.day, x.opens]));
    return { page, reads };
};
/** People who opened a written page. Day by day the higher of GoatCounter and our own count: ad blockers hide some visits from GoatCounter. */
export function openedIn(stats: AdminStats, path: string, r: Range | null): number {
    if (!r) return 0;
    const { page, reads } = daysOfPage(stats, path, r);
    let n = pageVisitors(page, r);
    for (const [d, own] of reads) n += Math.max(0, own - (page?.days[d] ?? 0));
    return n;
}

export function writtenRows(stats: AdminStats, r: Range, before: Range | null): WrittenRow[] {
    const clicks = inRange(stats.clicks, r);
    return stats.written.filter(w => !w.draft).map(w => ({
        ...w,
        ...sumReading(stats.reading.filter(x => x.path === w.path && within(x.day, r))),
        opened: openedIn(stats, w.path, r),
        openedBefore: openedIn(stats, w.path, before),
        buys: clicks.filter(c => c.from === w.path || c.from.startsWith(`${w.path}?`)).length,
    })).sort((a, b) => b.opened - a.opened || a.title.localeCompare(b.title));
}

/** Opens and finished readings per day, over every written page. */
export function openedPerDay(stats: AdminStats, days: string[]): { day: string; opened: number; done: number }[] {
    const paths = new Set(stats.written.filter(w => !w.draft).map(w => w.path));
    const pages = (stats.traffic?.pages ?? []).filter(p => paths.has(p.path));
    const own = new Map<string, Map<string, ReadDay>>();
    for (const x of stats.reading) if (paths.has(x.path)) { const m = own.get(x.day) ?? new Map<string, ReadDay>(); m.set(x.path, x); own.set(x.day, m); }
    return days.map(day => {
        const reads = own.get(day);
        let opened = 0, done = 0;
        for (const p of pages) opened += Math.max(p.days[day] ?? 0, reads?.get(p.path)?.opens ?? 0);
        if (reads) for (const x of reads.values()) { done += x.done; if (!pages.some(p => p.path === x.path)) opened += x.opens; }
        return { day, opened, done: Math.min(done, opened) };
    });
}

/* ---------- words ---------- */

export const num = (n: number) => n.toLocaleString('en-US');
export const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
export const minutes = (secs: number) => (secs < 60 ? `${Math.round(secs)}s` : `${Math.floor(secs / 60)}m ${String(Math.round(secs % 60)).padStart(2, '0')}s`);
export const DEVICE: Record<string, string> = { mobile: 'Phone', tablet: 'Tablet', desktop: 'Computer' };
export const VIA: Record<string, string> = { none: 'Straight from a page', finder: 'After the Finder', search: 'After a search', vs: 'After VS' };

/* ---------- consoles by popularity ---------- */

export interface PopularRow {
    c: CatalogueRow; name: string;
    v7: number; before7: number; v30: number; all: number;
    /** Visitors in the dates picked at the top. */
    shown: number;
    clicks: number; trend: number[];
    rank: number | null;
    /** Places climbed since the week before; null when it had no visitors then. */
    moved: number | null;
    /** All its visitors came in the last 7 days. */
    fresh: boolean;
}

/** Every live console with its visitors over 7 days, 30 days, all time and the picked dates. */
export function popularConsoles(consoles: CatalogueRow[], stats: Pick<AdminStats, 'today' | 'traffic' | 'clicks'>, shown: Range): PopularRow[] {
    const { today, traffic } = stats;
    const week: Range = { kind: '7', from: addDays(today, -6), to: today };
    const weekBefore: Range = { kind: 'pick', from: addDays(today, -13), to: addDays(today, -7) };
    const month: Range = { kind: '30', from: addDays(today, -29), to: today };
    const pages = new Map((traffic?.pages ?? []).map(p => [p.path, p]));
    const clicks = tally(stats.clicks, c => c.slug);
    const rows = consoles.filter(c => c.status === 'published').map(c => {
        const p = pages.get(consolePath(c.slug));
        const v7 = pageVisitors(p, week), all = p?.total ?? 0;
        return {
            c, name: fullName(c), v7, before7: pageVisitors(p, weekBefore), v30: pageVisitors(p, month), all,
            shown: pageVisitors(p, shown), clicks: clicks.get(c.slug) ?? 0, trend: trendOf(p, today), fresh: v7 > 0 && v7 === all,
        };
    });
    const now = rankBy(rows, r => r.v7, r => r.c.id), then = rankBy(rows, r => r.before7, r => r.c.id);
    return rows.map(r => {
        const rank = now.get(r.c.id) ?? null, was = then.get(r.c.id) ?? null;
        return { ...r, rank, moved: rank && was ? was - rank : null };
    });
}

/** One console's numbers, for the lists and the editors. */
export interface ConsoleNumbers {
    v7: number; before7: number; v30: number; all: number; clicks: number;
    /** Visitors per day, last 14 days. */
    trend: number[];
    /** Buy clicks per shop, most first. */
    shops: [string, number][];
    /** Its place among the live consoles by visitors over 30 days. */
    rank: number | null;
}
export interface Numbers { today: string; live: number; freshness: Freshness | null; bySlug: Record<string, ConsoleNumbers> }
export const NO_NUMBERS: ConsoleNumbers = { v7: 0, before7: 0, v30: 0, all: 0, clicks: 0, trend: [], shops: [], rank: null };

export function numbersFor(consoles: CatalogueRow[], stats: Pick<AdminStats, 'today' | 'traffic' | 'clicks'>): Numbers {
    const rows = popularConsoles(consoles, stats, { kind: '30', from: addDays(stats.today, -29), to: stats.today });
    const rank = rankBy(rows, r => r.v30, r => r.c.id);
    const shops = new Map<string, Map<string, number>>();
    for (const c of stats.clicks) if (c.slug) { const m = shops.get(c.slug) ?? new Map<string, number>(); addTo(m, c.shop); shops.set(c.slug, m); }
    const t = stats.traffic;
    return {
        today: stats.today, live: rows.length,
        freshness: t && { hasKey: t.hasKey, stale: t.stale, syncedAt: t.syncedAt },
        bySlug: Object.fromEntries(rows.map(r => [r.c.slug, {
            v7: r.v7, before7: r.before7, v30: r.v30, all: r.all, clicks: r.clicks, trend: r.trend,
            shops: topOf(shops.get(r.c.slug) ?? new Map()), rank: rank.get(r.c.id) ?? null,
        }])),
    };
}

/** What the editor's "What's left" list goes by. */
export interface ConsoleFacts { photo: boolean; variant: boolean; price: boolean; link: 'yes' | 'no' | 'not needed'; description: boolean; prosCons: boolean }

/** What the last Google report says about one page. */
export function onGoogle(g: GoogleReport | null, slug: string): { text: string; bad: boolean } {
    if (!g) return { text: 'No Google report yet.', bad: false };
    const row = g.pages.find(p => p.path === consolePath(slug));
    const days = `${fmtDay(g.from)} to ${fmtDay(g.to)}`;
    if (row) return { text: `Shown ${num(row.shown)} times, ${row.rate}% clicked, average position ${row.position}. Counted from ${days}.`, bad: false };
    if (g.missing.thin.includes(slug)) return { text: `Google read this page and left it out as too thin (${fmtDay(g.madeOn)}). A description in your own words helps most.`, bad: true };
    if (g.missing.unknown.includes(slug) || g.missing.waiting.includes(slug)) return { text: `Not in Google’s results yet (${fmtDay(g.madeOn)}).`, bad: true };
    return { text: `Not among the most shown pages in the last report, ${days}.`, bad: false };
}
const fmtDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** What each address is called, for lists that would otherwise show a path. */
export function pageTitles(stats: AdminStats, consoles: CatalogueRow[]): Map<string, string> {
    return new Map([
        ...(stats.traffic?.pages ?? []).map(p => [p.path, p.title] as const),
        ...consoles.map(c => [consolePath(c.slug), fullName(c)] as const),
        ...stats.written.map(w => [w.path, w.title] as const),
        ['/', 'Homepage'] as const,
    ]);
}
