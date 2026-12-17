import { SYSTEM_TIERS } from '../config/emulation';
import type { ConsoleVariant, EmulationProfile, VariantInputProfile } from '../types';
import { noEmDash } from './verdict';
import { storageGb, storageLabel } from '../utils/storage';

/* PROS AND CONS FROM THE SPECS
 *
 * Every line is a measurement or an emulation grade, never an opinion: opinionated copy
 * has to be human-written. Relative words ("cheap", "big battery", "light") are decided
 * by where the device sits among published emulation handhelds, bottom or top quarter,
 * so they hold up when the catalogue changes.
 *
 * Plain words on purpose (owner, Dec 2026): "Expensive ($244)", not "costs more than
 * three in four handhelds". No comparisons with a count of other devices.
 *
 * Hand-written pros or cons on the console replace the generated list for that side. */

export interface SpecPools {
    /** Ascending, published emulation handhelds only. */
    prices: number[];
    batteriesMah: number[];
    weightsG: number[];
}

export interface ProsCons {
    pros: string[];
    cons: string[];
}

const MAX_PROS = 4;
const MAX_CONS = 3;
/** Under this many devices a quartile means little, so no relative claims at all. */
const MIN_POOL = 12;

/** Share of the pool strictly below `value`, 0..1. Null when the pool is too small. */
function rank(pool: number[], value: number | null | undefined): number | null {
    if (!value || value <= 0 || pool.length < MIN_POOL) return null;
    let below = 0;
    for (const p of pool) if (p < value) below++;
    return below / pool.length;
}

const num = (n: number) => n.toLocaleString('en-US');
const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
const list = (items: string[], joiner = 'and'): string =>
    items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${joiner} ${items[items.length - 1]}`;

const grade = (p: EmulationProfile, key: string) => String((p as any)?.[key] ?? '');
const GOOD = new Set(['Perfect', 'Great', 'Playable']);

/** Index of the highest tier with any system Playable or better, -1 if none. */
function reachTier(p: EmulationProfile): number {
    for (let i = SYSTEM_TIERS.length - 1; i >= 0; i--) {
        if (SYSTEM_TIERS[i].systems.some(s => GOOD.has(grade(p, s.key)))) return i;
    }
    return -1;
}

/* The systems people shop by. Master System, Saturn, Xbox and Xbox 360 are graded but
 * rarely why anyone buys a handheld, so they stay out of the sentences. */
const HEADLINE = new Set([
    'ps1_state', 'n64_state', 'nds_state', 'dreamcast_state',
    'psp_state', 'x3ds_state',
    'ps2_state', 'gamecube_state',
    'wii_state', 'wii_u', 'ps3_state', 'switch_state',
]);

/** Shorter names for sentences, where "PlayStation" reads as the brand. */
const SHORT: Record<string, string> = { ps1_state: 'PS1', nds_state: 'DS' };

/** Headline systems in tiers [from..to], highest tier first. */
function headline(from: number, to: number) {
    const out: { key: string; label: string }[] = [];
    for (let i = Math.min(to, SYSTEM_TIERS.length - 1); i >= Math.max(0, from); i--) {
        for (const s of SYSTEM_TIERS[i].systems) if (HEADLINE.has(s.key)) out.push({ key: s.key, label: SHORT[s.key] ?? s.label });
    }
    return out;
}

/** "Runs PS2 and GameCube perfectly, and Switch and 3DS well". */
function emulationPro(p: EmulationProfile, top: number): string | null {
    if (top < 1) return null;
    const pool = headline(top - 1, top);
    const perfect = pool.filter(s => grade(p, s.key) === 'Perfect').map(s => s.label).slice(0, 3);
    const well = pool.filter(s => ['Great', 'Playable'].includes(grade(p, s.key))).map(s => s.label).slice(0, 3);
    if (perfect.length && well.length) return `Runs ${list(perfect)} perfectly, and ${list(well)} well`;
    if (perfect.length) return `Runs ${list(perfect)} perfectly`;
    if (well.length) return `Runs ${list(well)} well`;
    return null;
}

/** The highest systems that nearly work, or the next step up it cannot run. */
function emulationCon(p: EmulationProfile, top: number): string | null {
    const struggles = headline(Math.max(top, 0), SYSTEM_TIERS.length - 1)
        .filter(s => grade(p, s.key) === 'Struggles').map(s => s.label).slice(0, 2);
    if (struggles.length) return `${list(struggles)} ${struggles.length > 1 ? 'struggle' : 'struggles'}`;
    // Nothing nearly works above its reach: name the next tier up, unless that is the
    // top tier, where nobody expects a budget device to run Switch.
    const next = top + 1;
    if (next < 1 || next >= SYSTEM_TIERS.length - 1) return null;
    const cant = headline(next, next).filter(s => ['Unplayable', 'Struggles', ''].includes(grade(p, s.key))).map(s => s.label);
    if (top + 2 < SYSTEM_TIERS.length - 1) {
        cant.push(...headline(next + 1, next + 1).filter(s => ['Unplayable', ''].includes(grade(p, s.key))).map(s => s.label));
    }
    return cant.length ? `Can't run ${list(cant.slice(0, 3), 'or')}` : null;
}

const isOled = (t?: string | null) => /oled/i.test(t ?? '') && !/monochrome/i.test(t ?? '');

function screenPro(v: Partial<ConsoleVariant>): string | null {
    const size = Number(v.screen_size_inch) || 0;
    const hz = Number(v.refresh_rate_hz) || 0;
    const oled = isOled(v.display_type);
    if (!oled && hz < 90) return null;
    const kind = oled ? (/amoled/i.test(v.display_type ?? '') ? 'AMOLED' : 'OLED') : '';
    const sizeTxt = size ? `${size}" ` : '';
    const base = `${sizeTxt}${kind ? kind + ' ' : ''}screen`.trim();
    return hz >= 90 ? `${base} at ${hz} Hz` : base;
}

function wifiGen(spec?: string | null): number | null {
    const s = (spec ?? '').trim();
    if (!s || /dongle|adapter|usb|cartridge|removed/i.test(s)) return null;
    const m = s.match(/(?:wi-?fi\s*)?\b([4-7])(e)?\b/i);
    if (m) return Number(m[1]);
    if (/802\.11.*ac/i.test(s)) return 5;
    if (/802\.11.*n|bgn/i.test(s)) return 4;
    return null;
}

function hasVideoOut(v?: string | null): boolean | null {
    const s = (v ?? '').trim();
    if (!s) return null;
    if (/^(no|none)$/i.test(s)) return false;
    if (/prototype|developer|custom cable/i.test(s)) return false;
    return true;
}

export function buildProsCons(opts: {
    variant: Partial<ConsoleVariant> | null | undefined;
    profile: EmulationProfile | null | undefined;
    input?: VariantInputProfile | null;
    pools: SpecPools | null | undefined;
    deviceCategory?: string | null;
}): ProsCons {
    const { variant: v, profile, input, pools, deviceCategory } = opts;
    const pros: string[] = [];
    const cons: string[] = [];
    if (!v) return { pros, cons };

    // Relative claims only against emulation handhelds: a PC handheld is not "expensive"
    // next to a $60 Miyoo, it is a different product.
    const relative = deviceCategory === 'emulation' && pools;
    const price = Number(v.price_launch_usd) || null;
    const priceRank = relative ? rank(pools!.prices, price) : null;
    const mah = Number(v.battery_capacity_mah) || null;
    const batteryRank = relative ? rank(pools!.batteriesMah, mah) : null;
    const weight = Number(v.weight_g) || null;
    const weightRank = relative ? rank(pools!.weightsG, weight) : null;

    const top = profile ? reachTier(profile) : -1;

    // PROS, strongest first.
    if (priceRank !== null && price && priceRank <= 0.25) pros.push(`Cheap (${money(price)})`);
    const screen = screenPro(v);
    if (screen) pros.push(screen);
    if (batteryRank !== null && mah && batteryRank >= 0.7) pros.push(`Big ${num(mah)} mAh battery`);
    const emu = profile ? emulationPro(profile, top) : null;
    if (emu) pros.push(emu);

    if (input) {
        const sticks = input.stick_tech === 'hall' || input.stick_tech === 'tmr';
        const bits: string[] = [];
        if (sticks) bits.push(input.stick_tech === 'tmr' ? 'TMR sticks that don\'t drift' : 'Hall-effect sticks that don\'t drift');
        if (sticks && input.stick_clicks) bits.push('stick clicks');
        if (input.has_rumble) bits.push('rumble');
        if ((input.back_button_count ?? 0) > 0) bits.push(`${input.back_button_count === 2 ? 'two' : 'four'} back buttons`);
        if (sticks && bits.length) {
            const [first, ...rest] = bits;
            pros.push(rest.length ? `${first}, with ${list(rest)}` : first);
        } else if (bits.length >= 2) {
            pros.push(list(bits).replace(/^./, c => c.toUpperCase()));
        }
    }

    const extras: string[] = [];
    const gen = wifiGen(v.wifi_specs);
    if (gen && gen >= 6) extras.push(`Wi-Fi ${gen}`);
    if (hasVideoOut(v.video_out)) extras.push('video out');
    if (v.cooling_type === 'active' || v.cooling_type === 'hybrid' || (v.cooling_fan_count ?? 0) > 0) extras.push('a fan for long sessions');
    if (extras.length >= 2) pros.push(list(extras).replace(/^./, c => c.toUpperCase()));

    if (weightRank !== null && weight && weightRank <= 0.25) pros.push(`Light at ${num(weight)} g`);

    // CONS, most important first.
    if (priceRank !== null && price && priceRank >= 0.75) cons.push(`Expensive (${money(price)})`);
    if (batteryRank !== null && mah && batteryRank <= 0.25) cons.push(`Small battery (${num(mah)} mAh)`);
    const weak = profile ? emulationCon(profile, top) : null;
    if (weak) cons.push(weak);

    const missing: string[] = [];
    if (input && (input.stick_count ?? 0) > 0 && input.stick_clicks === false) missing.push('no stick clicks');
    if (hasVideoOut(v.video_out) === false) missing.push('no video out');
    if (v.has_headphone_jack === false) missing.push('no headphone jack');
    if (missing.length) cons.push(list(missing).replace(/^./, c => c.toUpperCase()));

    const storage = storageGb(v.storage_mb) ?? 0;
    if (storage > 0 && storage <= 16 && v.storage_expandable !== false) {
        cons.push(`Only ${storageLabel(v.storage_mb)} of storage, so you'll need a microSD card`);
    }
    if (gen === 4) cons.push('Older Wi-Fi (Wi-Fi 4)');
    if (weightRank !== null && weight && weightRank >= 0.9) cons.push(`Heavy at ${num(weight)} g`);

    return {
        pros: pros.slice(0, MAX_PROS).map(noEmDash),
        cons: cons.slice(0, MAX_CONS).map(noEmDash),
    };
}
