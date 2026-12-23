/* The version cards on a console page. Each card says exactly what sets that version
 * apart (owner, Dec 2026: "find another way to show the differences"), so nobody has to
 * click through the specs to find out. The line above the cards sums it up: "They differ
 * in memory and storage. The rest is the same."
 *
 * Version names come from the import as shorthand ("16+1T", "8+128 D-pad Top", "LCD + 64",
 * "SD865"), so the card is built from the saved specs and only the words left over from
 * the name ("Unmarked Edition", "4 Buttons") are kept. */

import { variantLabel } from '../variants/label';
import { storageLabel } from '../utils/storage';
import { chipName, memoryLabel, specSheet, type SpecBox } from './spec-sheet';

type Row = Record<string, any>;

export interface VersionCard {
    id: string;
    title: string;
    /** What else sets it apart, a few words each. */
    detail: string[];
    price: number | null;
}

const MEMORY = /\(?\b\d+\s*[+/]\s*\d+\s*(?:TB|T|GB|G)?\b\)?|\b\d+GB-\d+TB\b|\+\s*\d+\s*(?:TB|T|GB)?\b|\b\d+\s*GB\b|^\d+G_/gi;
const LAYOUT = /(d-?_?pad|stick)[\s_]*(?:on[\s_]*)?top/i;

/** True when at least two versions have a known value and those values are not the same. */
const differs = (vs: Row[], get: (v: Row) => unknown): boolean =>
    new Set(vs.map(get).filter((x) => x !== null && x !== undefined && x !== '').map((x) => JSON.stringify(x))).size > 1;

function leftover(v: Row): string {
    let s = String(v.variant_name ?? '').trim();
    if (v.soc_name) s = s.replace(String(v.soc_name), '');
    s = s.replace(/^AI\d{3}\b/, '').replace(/^(?:D|SD)\d{3,4}$/, '').replace(MEMORY, ' ').replace(LAYOUT, ' ');
    return s.replace(/\bButtons\b/, 'buttons').replace(/[·+_-]\s*$|^\s*[·+_-]/g, ' ').replace(/\s*·\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Rows of the specs sheet, grouped into the words people use for them. */
const WORDS: Record<string, string> = {
    'memory:Storage': 'storage', 'memory:Storage type': 'storage', 'system:Wi-Fi': 'Wi-Fi', 'connections:Wi-Fi': 'Wi-Fi',
    'system:Bluetooth': 'Bluetooth', 'connections:Bluetooth': 'Bluetooth', 'size:Weight': 'weight', 'size:Material': 'material',
    'controls:D-pad': 'D-pad position', 'controls:Stick layout': 'D-pad position', 'system:Video out': 'video out', 'connections:Video out': 'video out',
};
const BOX_WORD: Record<string, string> = {
    screen: 'screen', screen2: '2nd screen', controls: 'controls', chip: 'chip', size: 'size', memory: 'memory', battery: 'battery', system: 'system', games: 'system', connections: 'connections',
};
const SKIP = new Set(['Released', 'Model number', 'Software', 'Maker', 'Also called', 'Architecture', 'Core types', 'Notes', 'Extra buttons']);
const ORDER = ['chip', 'memory', 'storage', 'D-pad position', 'controls', 'screen', '2nd screen', 'battery', 'size', 'weight', 'material', 'colors', 'system', 'Wi-Fi', 'Bluetooth', 'video out', 'connections'];

function wordsFor(sheets: SpecBox[][]): string[] {
    const seen: Record<string, Set<string>> = {};
    const put = (k: string, v: string | null | undefined) => { if (v) (seen[k] ??= new Set()).add(v); };
    for (const sheet of sheets) {
        for (const b of sheet) {
            put(`${b.key}:big`, b.key === 'memory' ? null : b.big);
            for (const r of b.rows) if (!SKIP.has(r.label)) put(`${b.key}:${r.label}`, String(r.value));
            for (const f of b.flags) put(`${b.key}:${f.label}`, String(f.yes));
            if (b.colors?.length) put('size:Colors', b.colors.map((c) => c.name.toLowerCase()).sort().join());
        }
    }
    const words = new Set<string>();
    for (const [k, vals] of Object.entries(seen)) {
        if (vals.size < 2) continue;
        words.add(k === 'size:Colors' ? 'colors' : k === 'connections:big' ? 'Wi-Fi' : WORDS[k] ?? BOX_WORD[k.split(':')[0]]);
    }
    return ORDER.filter((w) => words.has(w));
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function versionCards(c: Row, variants: Row[]): { cards: VersionCard[]; note: string | null } {
    const price = (v: Row) => (Number(v.price_launch_usd) > 0 ? Number(v.price_launch_usd) : null);
    const chips = differs(variants, (v) => chipName(v).name);
    const ram = differs(variants, (v) => v.ram_mb);
    const rom = differs(variants, (v) => v.storage_mb);
    const screen = differs(variants, (v) => Number(v.screen_size_inch) || null);
    const battery = differs(variants, (v) => v.battery_capacity_mah ?? v.battery_capacity_wh);
    const named = variants.some((v) => String(v.variant_name ?? '').search(MEMORY) >= 0) && (ram || rom);

    // A word every version shares ("LCD", "Lite") says nothing about the difference.
    const words = variants.map((v) => leftover(v).split(' ').filter(Boolean));
    const shared = new Set((words[0] ?? []).filter((w) => words.every((ws) => ws.includes(w))));
    const extra = words.map((ws) => {
        const own = ws.filter((w) => !shared.has(w)).join(' ');
        return /^\d+$/.test(own) ? ws.join(' ') : own; // "4 buttons", not "4"
    });
    const titled = !named && extra.some((x) => x && !/^base$/i.test(x));

    const memory = (v: Row): string | null => {
        const both = memoryLabel(v.ram_mb, v.storage_mb);
        if (ram && rom) return both;
        const r = memoryLabel(v.ram_mb, null)?.replace(/ RAM$/, ' memory') ?? null;
        return ram ? r : rom ? (storageLabel(v.storage_mb) ? `${storageLabel(v.storage_mb)!.replace(' ', '\u00a0')} storage` : null) : null;
    };

    const cards = variants.map((v, i): VersionCard => {
        const chip = chips ? chipName(v).name : null;
        const layout = String(v.variant_name ?? '').match(LAYOUT)?.[1];
        const mem = memory(v);
        const spare = (/^base$/i.test(extra[i]) && !titled && (named || chips)) || (chip ?? '').includes(extra[i]);
        const name = spare ? '' : extra[i];
        const rest = [
            layout ? (/^s/i.test(layout) ? 'Stick on top' : 'D-pad on top') : null,
            screen && Number(v.screen_size_inch) ? `${Number(v.screen_size_inch)}″ screen` : null,
            battery ? (v.battery_capacity_mah ? `${Number(v.battery_capacity_mah).toLocaleString('en-US')}\u00a0mAh` : v.battery_capacity_wh ? `${v.battery_capacity_wh}\u00a0Wh` : null) : null,
        ];
        // The title is the thing people choose by: a real name first (Lite, Pro, Max), then
        // the chip, then the memory. Whatever is left goes on the line under it.
        const plain = name && !named;
        const parts = (plain ? [name, chip, mem, ...rest] : chip ? [chip, mem, ...rest, name] : [mem, ...rest, name]).filter(Boolean) as string[];
        const [title, ...detail] = parts.length ? parts : [variantLabel(v.variant_name)];
        return { id: v.id, title: title.charAt(0).toUpperCase() + title.slice(1), detail, price: price(v) };
    });

    // Two cards that read the same would be useless: fall back to the saved name.
    const key = (x: VersionCard) => [x.title, ...x.detail].join('|');
    cards.forEach((card, i) => {
        if (cards.some((o, k) => k !== i && key(o) === key(card))) card.title = variantLabel(variants[i].variant_name);
    });

    const at = (id: string) => variants.findIndex((v) => v.id === id);
    const big = (v: Row) => (Number(v.ram_mb) || 0) + (Number(v.storage_mb) || 0) / 1000;
    cards.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || big(variants[at(a.id)]) - big(variants[at(b.id)]) || a.title.localeCompare(b.title) || a.detail.join().localeCompare(b.detail.join()));

    let diff = wordsFor(variants.map((v) => specSheet(c, v)));
    if (diff.includes('Wi-Fi') && diff.includes('Bluetooth')) diff = diff.map((w) => (w === 'Wi-Fi' ? 'wireless' : w)).filter((w) => w !== 'Bluetooth');
    return { cards, note: diff.length ? `They differ in ${list(diff)}. The rest is the same.` : null };
}
