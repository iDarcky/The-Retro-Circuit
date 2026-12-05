import type { SearchBrand, SearchConsole, SearchGuide, SearchIndex, SystemKey } from './types';

/* The site search, run in the browser over the index from /search-index.json.
 *
 * - Names match word by word, ignoring spaces and punctuation ("rg 35xx sp" = RG35XXSP).
 * - Nicknames: the first letters plus numbers find a handheld ("rp6" = Retroid Pocket 6).
 * - Small typos are forgiven on longer words ("retriod" = Retroid).
 * - Plain words become filters: systems ("ps2"), prices ("under 200"), shapes
 *   ("clamshell", "game boy style"). A search made only of filters lists every match.
 * - "a vs b" offers that comparison. */

export interface Filter { key: string; label: string }

export interface ConsoleHit { c: SearchConsole; score: number }
export interface PairHit { a: SearchConsole; b: SearchConsole; href: string }

export interface SearchResults {
    consoles: ConsoleHit[];
    brands: SearchBrand[];
    pairs: PairHit[];
    guides: SearchGuide[];
    filters: Filter[];
    /** The system a filter asked about, so rows can show its grade. */
    system?: SystemKey;
    /** "a vs b": the comparison is the answer, so it is listed first. */
    versus?: boolean;
    /** Set when the top handheld was found by its nickname: "read as Retroid Pocket 6". */
    readAs?: string;
}

export const SYSTEM_LABELS: Record<SystemKey, string> = {
    ps1: 'PS1', n64: 'N64', dreamcast: 'Dreamcast', saturn: 'Saturn', nds: 'DS', psp: 'PSP',
    x3ds: '3DS', vita: 'Vita', ps2: 'PS2', gamecube: 'GameCube', wii: 'Wii', wiiu: 'Wii U',
    switch: 'Switch', ps3: 'PS3',
    gb: 'Game Boy', gbc: 'Game Boy Color', gba: 'GBA', nes: 'NES', snes: 'SNES', genesis: 'Genesis',
};

/** Systems from easiest to hardest to emulate, for "plays well up to". */
const SYSTEM_TIERS: SystemKey[] = ['gb', 'nes', 'gbc', 'genesis', 'snes', 'gba', 'ps1', 'n64', 'nds', 'saturn', 'dreamcast',
    'psp', 'x3ds', 'vita', 'ps2', 'gamecube', 'wii', 'ps3', 'wiiu', 'switch'];

/** The hardest system a handheld plays at Great or better, e.g. "PS2". */
export function playsUpTo(c: Pick<SearchConsole, 'emu'>): string | null {
    for (let i = SYSTEM_TIERS.length - 1; i >= 0; i--) {
        const g = c.emu[SYSTEM_TIERS[i]];
        if (g !== undefined && g >= 3) return SYSTEM_LABELS[SYSTEM_TIERS[i]];
    }
    return null;
}

/** Words that name a system. Phrases are folded into one word before splitting. */
const SYSTEM_WORDS: Record<string, SystemKey> = {
    ps1: 'ps1', psx: 'ps1', psone: 'ps1', n64: 'n64', dreamcast: 'dreamcast', saturn: 'saturn',
    nds: 'nds', psp: 'psp', '3ds': 'x3ds', vita: 'vita', psvita: 'vita', ps2: 'ps2',
    gamecube: 'gamecube', ngc: 'gamecube', wii: 'wii', wiiu: 'wiiu', switch: 'switch', ps3: 'ps3',
    gb: 'gb', gameboy: 'gb', gbc: 'gbc', gba: 'gba', nes: 'nes', snes: 'snes', genesis: 'genesis', megadrive: 'genesis',
};
const PHRASES: [RegExp, string][] = [
    [/\bplay ?station ?(1|one)\b/g, 'ps1'], [/\bplay ?station ?2\b/g, 'ps2'], [/\bplay ?station ?3\b/g, 'ps3'],
    [/\bplay ?station portable\b/g, 'psp'], [/\b(ps|play ?station) vita\b/g, 'vita'],
    [/\bnintendo 64\b/g, 'n64'], [/\bgame ?cube\b/g, 'gamecube'], [/\bwii u\b/g, 'wiiu'],
    [/\bnintendo switch\b/g, 'switch'], [/\bnintendo ds\b/g, 'nds'], [/\bnintendo 3ds\b/g, '3ds'],
    [/\b(game ?boy|gb)[ -]style\b/g, 'vertical'], [/\bflip phone\b/g, 'clamshell'],
    [/\bgame ?boy advance\b/g, 'gba'], [/\bgame ?boy colou?r\b/g, 'gbc'], [/\bsuper nintendo\b/g, 'snes'],
    [/\bmega ?drive\b/g, 'genesis'], [/\bgame ?boy\b/g, 'gameboy'],
];
const SHAPES: Record<string, string> = { clamshell: 'Clamshell', clamshells: 'Clamshell', vertical: 'Vertical', horizontal: 'Horizontal' };
/** Words that carry no meaning in a search like "handhelds that play ps2 well". */
const FILLER = new Set(['a', 'an', 'the', 'for', 'that', 'which', 'with', 'and', 'play', 'plays', 'playing', 'run', 'runs', 'running',
    'emulate', 'emulates', 'emulation', 'handheld', 'handhelds', 'console', 'consoles', 'device', 'devices', 'good', 'well', 'best', 'can', 'games', 'style', 'shaped', 'in', 'of']);

export const normalize = (s: string) =>
    s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9$.<> ]+/g, ' ').replace(/\s+/g, ' ').trim();
export const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** "Retroid" + "Pocket 6" reads "Retroid Pocket 6"; "Steam Deck" by Valve keeps one Valve. */
export function displayName(c: Pick<SearchConsole, 'brand' | 'name'>): string {
    if (!c.brand) return c.name;
    return c.name.toLowerCase().startsWith(c.brand.toLowerCase()) ? c.name : `${c.brand} ${c.name}`;
}

/** First letters of the words, numbers kept whole: Retroid Pocket 6 -> rp6. */
function initials(s: string): string {
    return normalize(s).split(' ').map((w) => (/^\d/.test(w) ? w : w[0] ?? '')).join('');
}

function lev(a: string, b: string, max: number): number {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        let rowMin = i;
        for (let j = 1; j <= b.length; j++) {
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            rowMin = Math.min(rowMin, cur[j]);
        }
        if (rowMin > max) return max + 1;
        prev = cur;
    }
    return prev[b.length];
}

interface Parsed { text: string[]; system?: SystemKey; maxPrice?: number; minPrice?: number; shape?: string; versus?: [string, string] }

export function parseQuery(raw: string): Parsed {
    let q = normalize(raw);
    const vs = q.split(/\s+(?:vs\.?|versus)\s+/);
    if (vs.length === 2 && vs[0] && vs[1]) return { text: [], versus: [vs[0], vs[1]] };

    for (const [re, to] of PHRASES) q = q.replace(re, to);
    const out: Parsed = { text: [] };
    q = q.replace(/(?:under|below|less than|cheaper than|max|up to|<)\s*\$?\s*(\d{2,4})/g, (_, n) => { out.maxPrice = Number(n); return ' '; });
    q = q.replace(/(?:over|above|more than|from|>)\s*\$?\s*(\d{2,4})/g, (_, n) => { out.minPrice = Number(n); return ' '; });
    q = q.replace(/\$\s*(\d{2,4})/g, (_, n) => { out.maxPrice = Number(n); return ' '; });
    for (const w of q.split(' ').filter(Boolean)) {
        if (SYSTEM_WORDS[w] && !out.system) out.system = SYSTEM_WORDS[w];
        else if (SHAPES[w] && !out.shape) out.shape = SHAPES[w];
        else if (w === 'cheap' && out.maxPrice === undefined) out.maxPrice = 100;
        else if (!FILLER.has(w) && w !== '$') out.text.push(w.replace(/[$.<>]/g, ''));
    }
    out.text = out.text.filter(Boolean);
    return out;
}

/* ---- console matching ---- */

interface Prepared { c: SearchConsole; words: string[]; full: string; name: string; extra: string; nick: string }

const cache = new WeakMap<SearchIndex, Prepared[]>();
function prepare(index: SearchIndex): Prepared[] {
    let p = cache.get(index);
    if (!p) {
        p = index.consoles.map((c) => {
            const fullText = `${c.brand} ${c.name}`;
            return {
                c,
                words: normalize(`${fullText} ${c.chips.join(' ')}`).split(' '),
                full: compact(fullText),
                name: compact(c.name),
                extra: compact(`${c.chips.join(' ')} ${c.models.join(' ')}`),
                nick: initials(fullText),
            };
        });
        cache.set(index, p);
    }
    return p;
}

/** How well one typed word fits a console: 4 whole word .. 1 typo, 0 no. */
function tokenScore(p: Prepared, tok: string): { s: number; fuzzy?: boolean; nick?: boolean } {
    if (p.words.includes(tok)) return { s: 4 };
    if (tok === p.nick && tok.length >= 2) return { s: 4, nick: true };
    if (p.words.some((w) => w.startsWith(tok))) return { s: 3 };
    if (tok.length >= 2 && (p.full.includes(tok) || p.extra.includes(tok))) return { s: 2 };
    if (tok.length >= 4) {
        const max = tok.length >= 7 ? 2 : 1;
        if (p.words.some((w) => w.length >= 3 && lev(tok, w.slice(0, tok.length + 1), max) <= max || lev(tok, w, max) <= max)) return { s: 1, fuzzy: true };
    }
    return { s: 0 };
}

function matchConsoles(prep: Prepared[], text: string[]): { hits: ConsoleHit[]; readAs?: string } {
    if (!text.length) return { hits: prep.map((p) => ({ c: p.c, score: 0 })) };
    const qc = compact(text.join(''));
    const hits: (ConsoleHit & { odd: boolean })[] = []; // odd = found by nickname
    for (const p of prep) {
        let score = 0, odd = false, ok = true;
        for (const tok of text) {
            const r = tokenScore(p, tok);
            if (!r.s) { ok = false; break; }
            score += r.s * 10;
            if (r.nick) odd = true;
        }
        // The whole query as one run of letters: "rg35xx sp", "odin3", "retroidpocket6".
        if (!ok && qc.length >= 3 && (p.full.includes(qc) || p.nick === qc)) { ok = true; score = 25; odd = p.nick === qc; }
        if (!ok) continue;
        if (qc === p.name || qc === p.full) score += 30;
        else if (qc === p.nick) score += 25;
        else if (p.full.startsWith(qc) || p.name.startsWith(qc)) score += 10;
        if (p.c.popular !== undefined) score += 3 - p.c.popular * 0.3;
        hits.push({ c: p.c, score, odd });
    }
    hits.sort((a, b) => b.score - a.score || displayName(a.c).localeCompare(displayName(b.c)));
    const top = hits[0];
    return { hits, readAs: top?.odd ? displayName(top.c) : undefined };
}

function bestConsole(prep: Prepared[], side: string): SearchConsole | undefined {
    const text = normalize(side).split(' ').filter((w) => w && !FILLER.has(w));
    return matchConsoles(prep, text).hits[0]?.c;
}

const arenaHref = (a: string, b: string) => `/arena/${[a, b].sort().join('-vs-')}`;

export function runSearch(index: SearchIndex, raw: string): SearchResults {
    const raw0 = raw;
    const prep = prepare(index);
    const q = parseQuery(raw);
    const bySlug = new Map(index.consoles.map((c) => [c.slug, c]));

    if (q.versus) {
        const a = bestConsole(prep, q.versus[0]);
        const b = bestConsole(prep, q.versus[1]);
        const pairs = a && b && a.slug !== b.slug ? [{ a, b, href: arenaHref(a.slug, b.slug) }] : [];
        const consoles = [a, b].filter((c): c is SearchConsole => !!c).filter((c, i, xs) => xs.indexOf(c) === i).map((c) => ({ c, score: 0 }));
        return { consoles, brands: [], pairs, guides: [], filters: [], versus: pairs.length > 0 };
    }

    const filters: Filter[] = [];
    if (q.system) filters.push({ key: 'system', label: `Play ${SYSTEM_LABELS[q.system]} well` });
    if (q.maxPrice !== undefined) filters.push({ key: 'max', label: `Cost under $${q.maxPrice}` });
    if (q.minPrice !== undefined) filters.push({ key: 'min', label: `Cost over $${q.minPrice}` });
    if (q.shape) filters.push({ key: 'shape', label: q.shape === 'Vertical' ? 'Vertical (Game Boy style)' : q.shape });

    const passes = (c: SearchConsole) =>
        (!q.system || (c.emu[q.system] ?? -1) >= 2) &&
        (q.maxPrice === undefined || (c.price !== null && c.price <= q.maxPrice)) &&
        (q.minPrice === undefined || (c.price !== null && c.price >= q.minPrice)) &&
        (!q.shape || c.shape?.toLowerCase() === q.shape.toLowerCase());

    const { hits, readAs } = matchConsoles(prep, q.text);
    let consoles = hits.filter((h) => passes(h.c));
    if (!q.text.length) {
        if (!filters.length) consoles = [];
        // A list made only of filters: best at the asked system first, then cheapest.
        const sys = q.system;
        consoles.sort((x, y) =>
            (sys ? (y.c.emu[sys] ?? 0) - (x.c.emu[sys] ?? 0) : 0) ||
            ((x.c.price ?? 1e9) - (y.c.price ?? 1e9)) ||
            displayName(x.c).localeCompare(displayName(y.c)));
        // A word read as a filter may also be a name: "switch" is a system and a handheld.
        const words = normalize(raw).split(' ').filter((w) => w && !FILLER.has(w));
        const named = matchConsoles(prep, words).hits.filter((h) => h.score >= 30);
        if (named.length) consoles = [...named, ...consoles.filter((h) => !named.some((n) => n.c === h.c))];
    }

    const brands = q.text.length && !filters.length
        ? index.brands.filter((b) => {
            const words = normalize(b.name).split(' ');
            const bc = compact(b.name);
            return q.text.every((t) => words.some((w) => w.startsWith(t) || (t.length >= 4 && lev(t, w, 1) <= 1))) || (compact(q.text.join('')).length >= 3 && bc.startsWith(compact(q.text.join(''))));
        }).sort((a, b) => b.count - a.count)
        : [];

    const guides = index.guides.filter((g) => {
        if (q.text.length) {
            const words = normalize(`${g.title} ${g.keywords}`).split(' ');
            if (!q.text.every((t) => words.some((w) => w.startsWith(t)))) return false;
            return true;
        }
        if (!filters.length) return false;
        const raw = normalize(raw0).split(' ').filter((w) => w && !FILLER.has(w) && !/^\d+$/.test(w) && !['under', 'over', 'below', 'above'].includes(w));
        const gw = normalize(`${g.title} ${g.keywords}`).split(' ');
        if (raw.length && raw.every((t) => gw.some((w) => w.startsWith(t)))) return true;
        return (q.system && g.system === q.system) || (q.shape && g.shape === q.shape) ||
            (q.maxPrice !== undefined && g.maxPrice !== undefined && g.maxPrice >= q.maxPrice && g.maxPrice - q.maxPrice < 100);
    }).sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'best' ? -1 : 1));

    // Curated comparisons around the top handheld.
    const top = q.text.length ? consoles[0]?.c : undefined;
    const pairs: PairHit[] = top
        ? index.pairs.filter(([a, b]) => a === top.slug || b === top.slug)
            .map(([a, b]) => ({ a: bySlug.get(a === top.slug ? a : b)!, b: bySlug.get(a === top.slug ? b : a)!, href: arenaHref(a, b) }))
            .filter((p) => p.a && p.b)
        : [];

    return { consoles, brands, pairs, guides, filters, system: q.system, readAs: q.text.length ? readAs : undefined };
}
