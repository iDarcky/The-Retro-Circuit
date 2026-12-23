/* The specs sheet on a console page: always eight boxes, four in a row (owner, Dec 2026).
 *
 *   Screen · Controls · Chip · Size / Memory · Battery · System · Connections
 *
 * With two screens each screen gets its own box and System also holds the connections.
 * Original hardware shows Games in place of System when we know what it takes.
 *
 * This file turns one configuration's columns into those boxes: a big value, one short
 * line (phones only), then label/value rows and yes/no rows. Two rules everywhere:
 * unknown is left out (never shown as "no"), and imported free text is tidied here so the
 * page never prints "Andorid", "USB-C video Out" or "667:375". */

import { storageLabel } from '../utils/storage';
import { chipOf, TIER_MEANING, type ChipTier } from '../chips/tier';
import { colorSquares, type ColorSquare } from './colors';

export type SpecIcon = 'screen' | 'pad' | 'chip' | 'size' | 'memory' | 'battery' | 'system' | 'window' | 'games' | 'wifi';

export interface SpecRow { label: string; value: string | string[] }
export interface SpecFlag { label: string; yes: boolean }
export interface SpecBox {
    key: string;
    icon: SpecIcon;
    name: string;
    /** The headline value; null when nothing is known yet. */
    big: string | null;
    short: string | null;
    rows: SpecRow[];
    flags: SpecFlag[];
    /** Page listing every handheld that shares this chip or system. */
    href?: string | null;
    /** "A tier", with its plain meaning as the hover text. */
    tier?: { label: string; meaning: string } | null;
    colors?: ColorSquare[];
}

type Row = Record<string, any>;

/* ---------- small tools ---------- */
const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());
const num = (v: unknown): number | null => {
    const n = Number(v);
    return v !== null && v !== undefined && v !== '' && Number.isFinite(n) && n > 0 ? n : null;
};
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter(Boolean).map(String) : text(v) ? [text(v)] : []);
const trim = (n: number, digits = 1) => String(Number(n.toFixed(digits)));
const thousands = (n: number) => n.toLocaleString('en-US');
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** A number never wraps away from its unit. */
const unit = (v: string | number, u: string) => `${v}\u00a0${u}`;
const joinAnd = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const comma = (...xs: (string | null | undefined | false)[]) => xs.filter(Boolean).join(', ') || null;
const facet = (kind: string, v: string) => `/consoles/${kind}/${v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

const row = (label: string, value: string | string[] | number | null | undefined | false): SpecRow | null => {
    if (value === null || value === undefined || value === false || value === '') return null;
    if (Array.isArray(value)) return value.length ? { label, value } : null;
    return { label, value: String(value) };
};
const flag = (label: string, v: unknown): SpecFlag | null => (v === true || v === false ? { label, yes: v } : null);
const only = <T,>(xs: (T | null | undefined | false)[]): T[] => xs.filter(Boolean) as T[];

/* ---------- screen ---------- */
const RATIOS: [string, number][] = [['16:9', 16 / 9], ['16:10', 1.6], ['5:3', 5 / 3], ['3:2', 1.5], ['4:3', 4 / 3], ['31:27', 31 / 27], ['10:9', 10 / 9], ['1:1', 1]];

/** "16:9" out of the pixels, so an imported "667:375" still reads as 16:9. */
function shapeOf(x: number | null, y: number | null, saved: string): string | null {
    const m = saved.match(/(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)/);
    const r = x && y ? x / y : m ? Number(m[1]) / Number(m[2]) : null;
    if (!r) return null;
    const near = RATIOS.map(([n, v]) => ({ n, off: Math.abs(v - r) / v })).sort((a, b) => a.off - b.off)[0];
    if (near.off < 0.013) return near.n;
    return m ? `${m[1]}:${m[2]}` : null;
}

const panel = (v: unknown): string => text(v)
    .replace(/^(top|bottom):\s*/i, '')
    .replace(/\s*touchscreen$/i, '')
    .replace(/^ips\b/i, 'IPS');

const GLASS: Record<string, string> = { tempered_glass: 'Tempered', gorilla_glass: 'Gorilla Glass', plastic: 'Plastic' };

interface ScreenIn {
    key: string; name: string; inch: unknown; type: unknown; x: unknown; y: unknown; hz: unknown; nits: unknown; ppi: unknown;
    ratio: unknown; lens: unknown; laminated: unknown; tech: unknown; touch: unknown; part: 'top' | 'bottom' | null;
}

function screenBox(s: ScreenIn): SpecBox {
    const inch = num(s.inch), x = num(s.x), y = num(s.y), hz = num(s.hz), nits = num(s.nits), ppi = num(s.ppi);
    const type = panel(s.type) || null;
    const tech = text(s.tech);

    // Imported notes that belong to one screen of two: "152% sRGB - Top, 150% sRGB - Bottom".
    const gamuts = [...tech.matchAll(/(\d+)%\s*s(?:RGB|RBG)[^,]*?(top|bottom)?(?=,|$)/gi)];
    const gamut = (gamuts.find((g) => s.part && g[2]?.toLowerCase() === s.part) ?? gamuts[0])?.[1];
    const contrast = tech.match(/(\d[\d,]*)\s*:\s*1\s+contr/i)?.[1];
    const ms = tech.match(/(\d+)\s*ms\b/i)?.[1];
    const vrr = /\bVRR\b|variable refresh|freesync/i.test(tech);
    const gorilla = tech.match(/gorilla glass(?: victus)?/i)?.[0];
    const laminated = s.laminated === true || /laminat|optically bonded|\bOCA\b/i.test(tech);

    const glass = GLASS[text(s.lens)] ?? (gorilla ? gorilla.replace(/\b\w/g, (c) => c.toUpperCase()) : null);
    const res = x && y ? `${x}\u00a0×\u00a0${y}` : null;
    return {
        key: s.key,
        icon: 'screen',
        name: s.name,
        big: inch ? `${trim(inch, 2)}″` : null,
        short: comma(type?.replace(/\s*LCD$/i, '') || null, y === 1080 && x === 1920 ? '1080p' : res, hz && hz > 60 ? unit(hz, 'Hz') : null),
        rows: only([
            row('Type', type),
            row('Resolution', res),
            row('Refresh rate', hz && unit(trim(hz), 'Hz')),
            row('Brightness', nits && unit(thousands(nits), 'nits')),
            row('Sharpness', ppi && unit(Math.round(ppi), 'ppi')),
            row('Contrast', contrast && `${thousands(Number(contrast.replace(/,/g, '')))}:1`),
            row('Color range', gamut && `${gamut}%\u00a0sRGB`),
            row('Response time', ms && unit(ms, 'ms')),
            row('Shape', shapeOf(x, y, text(s.ratio))),
            row('Glass', glass && laminated ? `${glass}, laminated` : glass ?? (laminated ? 'Laminated' : null)),
        ]),
        flags: only([flag('Touchscreen', s.touch), vrr && { label: 'Variable refresh', yes: true }]),
    };
}

/* ---------- controls ---------- */
const TECH: Record<string, string> = {
    membrane: 'Membrane', microswitch: 'Microswitch', mechanical: 'Mechanical', hall: 'Hall-effect', tmr: 'TMR',
    potentiometer: 'Standard', spring: 'Spring', optical: 'Optical', capacitive: 'Capacitive',
};
const DPAD: Record<string, string> = { cross: 'Cross', disc: 'Disc', segmented: 'Split' };
const LABELS: Record<string, string> = { nintendo: 'Nintendo order', xbox: 'Xbox order', playstation: 'PlayStation order' };
const LAYOUT: Record<string, string> = { symmetric: 'Side by side', asymmetric: 'Offset', centered: 'In the middle' };
const TRIGGER: Record<string, string> = { analog: 'Analog', digital: 'Digital', none: 'None, L and R only' };
const SHOULDER: Record<string, string> = { stacked: 'One above the other', inline: 'In a row', shelf: 'On a shelf' };

/** "Analog, hall-effect", or just the part we know. */
const press = (type: string, tech: string): string | null => {
    const kind = TRIGGER[type] ?? null, how = TECH[tech] ?? null;
    return kind && how ? `${kind}, ${how === 'TMR' ? how : lower(how)}` : kind ?? how;
};

function controlsBox(v: Row): SpecBox {
    const p: Row = v.variant_input_profile ?? {};
    const sticks = typeof p.stick_count === 'number' ? p.stick_count : null;
    const pads = num(p.touchpad_count);
    const back = typeof p.back_button_count === 'number' ? p.back_button_count : null;
    const faces = num(p.face_button_count);
    const stickTech = TECH[p.stick_tech] ?? null;
    // "On top" or "below" only means something next to a stick.
    const spot = sticks ? ({ top: 'on top', bottom: 'below' } as Record<string, string>)[p.dpad_placement] : null;
    const dpad = DPAD[p.dpad_shape] ?? null;
    const extra = text(p.system_buttons_text).replace(/Volume,?\s*\+\s*\/?\s*[-_]+/i, 'Volume').replace(/\bVol\b(?!u)/, 'Volume').replace(/\s*\|\s*/g, ', ');
    const notes = /\|/.test(text(p.input_notes)) ? null : text(p.input_notes) || null;
    return {
        key: 'controls',
        icon: 'pad',
        name: 'Controls',
        big: sticks === null ? (faces ? `${faces} buttons` : null) : sticks === 0 ? 'No sticks' : `${sticks} stick${sticks > 1 ? 's' : ''}`,
        short: comma(stickTech, spot ? `D-pad ${spot}` : null, pads ? `${pads} touchpad${pads > 1 ? 's' : ''}` : null)
            ?? (sticks === 0 && faces ? `${faces} buttons` : null),
        rows: only([
            row('Stick type', stickTech),
            row('Stick layout', sticks ? LAYOUT[p.stick_layout] : null),
            row('D-pad', comma(dpad, spot) && upper(comma(dpad, spot)!)),
            row('D-pad type', TECH[p.dpad_tech]),
            row('Buttons', comma(faces ? String(faces) : null, LABELS[p.face_label_scheme] ?? null)),
            row('Button type', TECH[p.face_button_tech]),
            row('Triggers', press(p.trigger_type, p.trigger_tech)),
            row('L and R', p.trigger_type === 'none' ? null : SHOULDER[p.trigger_layout]),
            row('Bumpers', press(p.bumper_type, p.bumper_tech)),
            row('Back buttons', back ? String(back) : null),
            row('Touchpads', pads),
            row('Extra buttons', extra || null),
            row('Notes', notes),
        ]),
        flags: only([
            sticks ? flag('Stick clicks', p.stick_clicks) : null,
            flag('Rumble', p.has_rumble),
            flag('Gyro', p.has_gyro),
            back === 0 && { label: 'Back buttons', yes: false },
            pads ? flag('Touchpad clicks', p.touchpad_clickable) : null,
            p.has_keyboard === true && { label: 'Keyboard', yes: true },
        ]),
    };
}

/* ---------- chip ---------- */
const VENDORS = new Set(['MediaTek', 'AMD', 'Intel', 'NVIDIA', 'Rockchip', 'Allwinner', 'SigmaStar', 'Ingenic']);
/** "RK3566" says little on its own, so codes get the maker in front; "Helio G99" does not need it. */
const CODE = /^(?:[A-Z]{1,3}\d|zen\b)/i;
const ARCH: Record<string, string> = { arm64: 'ARM, 64-bit', arm32: 'ARM, 32-bit', armv7: 'ARM, 32-bit', x86_64: 'x86, 64-bit', x86: 'x86', mips: 'MIPS' };
const clean = (s: string) => s.replace(/[™®]/g, '').replace(/^UNISOC\b/, 'Unisoc').replace(/\s+/g, ' ').trim();

/** Chip name for people: maker in front of bare codes, a second name in brackets kept apart. */
export function chipName(v: Row): { name: string | null; maker: string | null; also: string | null } {
    let name = clean(text(v.soc_name) || text(v.cpu_model));
    if (!name) return { name: null, maker: null, also: null };
    const also = name.match(/\(([^)]+)\)\s*$/)?.[1] ?? null;
    name = name.replace(/\s*\([^)]+\)\s*$/, '');
    if (/^custom( soc)?$/i.test(name)) return { name: 'Custom chip', maker: null, also };
    const maker = text(v.soc_vendor);
    if (!VENDORS.has(maker) || name.toLowerCase().includes(maker.toLowerCase())) return { name, maker: null, also };
    return CODE.test(name) ? { name: `${maker} ${name}`, maker: null, also } : { name, maker, also };
}

/** "Cortex A-78" and "Kyro" are typing slips in the imported core names. */
const coreName = (s: string) => clean(s).replace(/Cortex[ -]*A-?(?=\d)/g, 'Cortex-A').replace(/Cortex X(?=\d)/g, 'Cortex-X').replace(/\bKyro\b/g, 'Kryo');

const speed = (min: unknown, max: unknown): string | null => {
    const hi = num(max) ?? num(min), lo = num(min);
    if (!hi) return null;
    const f = (n: number) => (hi >= 1000 ? trim(n / 1000, 2) : trim(n, 0));
    const u = hi >= 1000 ? 'GHz' : 'MHz';
    return lo && lo < hi ? `${f(lo)} to ${unit(f(hi), u)}` : unit(f(hi), u);
};

function cooling(v: Row): { row: string | null; short: string | null } {
    const fans = Number(v.cooling_fan_count) || 0;
    if (!v.cooling_type) return { row: null, short: null };
    const parts = [
        fans > 1 ? `${fans} fans` : fans === 1 || v.cooling_type === 'active' ? 'fan' : null,
        v.cooling_vapor_chamber && 'vapor chamber', v.cooling_heatpipe && 'heat pipe', v.cooling_heatsink && 'heatsink', v.cooling_vents && 'vents',
    ].filter(Boolean) as string[];
    const hasFan = fans > 0 || v.cooling_type !== 'passive';
    return {
        row: hasFan ? upper(joinAnd(parts)) || 'Fan' : parts.length ? `No fan, ${joinAnd(parts)}` : 'No fan',
        short: hasFan ? (fans > 1 ? `Cooled by ${fans} fans` : 'Cooled by a fan') : 'No fan',
    };
}

function chipBox(v: Row): SpecBox {
    const { name, maker, also } = chipName(v);
    const cores = num(v.cpu_cores), threads = num(v.cpu_threads);
    const cool = cooling(v);
    const amd = /^amd$/i.test(text(v.gpu_vendor) || text(v.soc_vendor));
    const gpu = clean(text(v.gpu_name) || text(v.gpu_model)).replace(/\bAdreno A (\d)/, 'Adreno A$1').replace(/\bMali[ -]?(?=G?\d)/, 'Mali-').replace(/^(Mali-G?\d+)-?(?=M[CP]\d)/, '$1 ');
    const clusters = (Array.isArray(v.cpu_clusters) ? v.cpu_clusters : [])
        .filter((c: Row) => c && c.core)
        .map((c: Row) => [c.count ? `${c.count}\u00a0×` : null, coreName(text(c.core)), num(c.clock_mhz) ? `at ${speed(null, c.clock_mhz)}` : null].filter(Boolean).join(' '));
    const node = text(v.cpu_process_node).match(/^(\d+(?:\.\d+)?)/)?.[1];
    const tier = chipOf(v)?.tier;
    return {
        key: 'chip',
        icon: 'chip',
        name: 'Chip',
        big: name,
        short: cool.short,
        rows: only([
            row('Maker', maker),
            row('Also called', also),
            row('Speed', num(v.cpu_clock_max_mhz) && num(v.cpu_clock_max_mhz)! >= 1000 ? `Up to ${speed(null, v.cpu_clock_max_mhz)}` : speed(v.cpu_clock_min_mhz, v.cpu_clock_max_mhz)),
            row('Cores', cores ? (threads && threads > cores ? `${cores}, with ${threads} threads` : String(cores)) : null),
            row('Core types', clusters),
            row('Process', node && unit(node, 'nm')),
            row('Architecture', ARCH[text(v.cpu_arch).toLowerCase()] ?? (/^mips$/i.test(text(v.cpu_architecture)) ? 'MIPS' : null)),
            row('Graphics', gpu || null),
            row('Graphics type', /RDNA/i.test(text(v.gpu_architecture)) && !/RDNA/i.test(gpu) ? text(v.gpu_architecture).replace(/^advance\s+/i, '') : null),
            row(amd ? 'Compute units' : 'Graphics cores', num(v.gpu_cores)),
            row('Graphics speed', num(v.gpu_clock_mhz) || num(v.gpu_clock_min_mhz) ? (() => {
                const hi = num(v.gpu_clock_mhz), lo = num(v.gpu_clock_min_mhz);
                return lo && hi && lo < hi ? `${thousands(lo)} to ${unit(thousands(hi), 'MHz')}` : unit(thousands((hi ?? lo)!), 'MHz');
            })() : null),
            row('Graphics power', num(v.gpu_teraflops) && `${trim(Number(v.gpu_teraflops))} teraflops`),
            row('Power use', num(v.tdp_wattage) && unit(trim(Number(v.tdp_wattage)), 'W')),
            row('Cooling', cool.row),
        ]),
        flags: [],
        href: text(v.soc_name) ? facet('chip', text(v.soc_name)) : null,
        tier: tier && tier !== 'NR' ? { label: `${tier} tier`, meaning: TIER_MEANING[tier as ChipTier] } : null,
    };
}

/* ---------- size ---------- */
const MATERIAL: Record<string, string> = {
    aluminium: 'Aluminum', 'metal (aluminum)': 'Aluminum', 'plastic & metal': 'Plastic and metal', 'plastic, glass': 'Plastic and glass', 'metal/glass': 'Metal and glass',
};
const cm = (mm: number) => trim(mm / 10);

function sizeBox(v: Row, folds: boolean): SpecBox {
    const w = num(v.width_mm), h = num(v.height_mm), d = num(v.depth_mm), g = num(v.weight_g);
    const weight = g ? unit(thousands(Math.round(g)), 'g') : null;
    const material = text(v.body_material);
    const squares = colorSquares(v.available_colors);
    const flat = w && h ? `${cm(w)}\u00a0× ${unit(cm(h), 'cm')}` : null;
    return {
        key: 'size',
        icon: 'size',
        name: 'Size',
        big: flat ?? weight,
        short: comma(d ? `${unit(cm(d), 'cm')} thick` : null, flat ? weight : null),
        rows: only([
            row('Measured', folds && flat ? 'Closed' : null),
            row('Thickness', d && unit(cm(d), 'cm')),
            row('Weight', flat ? weight : null),
            row('Material', material ? MATERIAL[material.toLowerCase()] ?? upper(material) : null),
        ]),
        flags: [],
        colors: squares,
    };
}

/* ---------- memory ---------- */
const CARD: Record<string, string> = {
    microsd: 'microSD', sd: 'SD', memory_stick: 'Memory Stick', cfexpress: 'CFexpress', proprietary: 'Its own cards',
    m2_2230: 'M.2 2230 SSD', m2_2242: 'M.2 2242 SSD', external_ssd: 'External SSD', mini_ssd: 'Mini SSD',
};
const ramLabel = (mb: number | null) => (mb ? (mb >= 1024 ? `${trim(mb / 1024, 2)} GB` : `${trim(mb, 2)} MB`) : null);

/** "8 + 128 GB", or "16 GB + 1 TB" when the units differ. */
export function memoryLabel(ramMb: unknown, storageMb: unknown): string | null {
    const ram = ramLabel(num(ramMb)), rom = storageLabel(storageMb as number);
    const nb = (s: string) => s.replace(' ', '\u00a0');
    if (ram && rom) return ram.slice(-2) === rom.slice(-2) ? `${ram.slice(0, -3)} + ${nb(rom)}` : `${nb(ram)} + ${nb(rom)}`;
    return ram ? `${nb(ram)} RAM` : rom ? `${nb(rom)} storage` : null;
}

const ramType = (v: unknown) => text(v).toUpperCase().replace(/^PDDR/, 'LPDDR').replace(/^DDDR/, 'DDR') || null;

function storageType(v: unknown): string | null {
    const t = text(v).replace(/™/g, '');
    if (/2230/.test(t) && /nvme/i.test(t)) return 'NVMe M.2 2230 SSD';
    const emmc = t.match(/emmc(?:\s*[\d.]+)?/i)?.[0];
    if (emmc) return emmc.replace(/emmc/i, 'eMMC');
    if (/^(internal|microsd)/i.test(t)) return null;
    return t || null;
}

function memoryBox(v: Row): SpecBox {
    const ram = ramLabel(num(v.ram_mb));
    // "Internal 128 GB, External MicroSD" was typed into the type field on a few rows.
    const typed = text(v.storage_type).match(/internal\s+(\d+)\s*GB(?!\s*\/)/i)?.[1];
    const romMb = num(v.storage_mb) ?? (typed ? Number(typed) * 1024 : null);
    const onCard = !romMb && /^microsd$/i.test(text(v.storage_type));
    const kinds = list(v.expansion_card_type);
    const slots = Number(v.expansion_slot_count) || 0;
    const card = kinds.length === 1 && slots > 1 ? `${slots}\u00a0${CARD[kinds[0]] ?? kinds[0]}` : kinds.map((k) => CARD[k] ?? k).join(' + ') || null;
    const slot = card ? (kinds.includes('proprietary') ? 'takes its own cards' : `${card}${slots > 1 ? ' slots' : ' slot'}`) : null;
    const speedClass = text(v.expansion_speed_class);
    return {
        key: 'memory',
        icon: 'memory',
        name: 'Memory',
        big: memoryLabel(v.ram_mb, romMb),
        short: comma(ram && romMb ? 'RAM + storage' : null, slot && !(ram && romMb) ? upper(slot).replace(/^Micro/, 'micro') : slot),
        rows: only([
            row('RAM', ram?.replace(' ', '\u00a0')),
            row('RAM type', ramType(v.ram_type)),
            row('RAM speed', num(v.ram_speed_mhz) && unit(thousands(Number(v.ram_speed_mhz)), 'MHz')),
            row('Storage', storageLabel(romMb)?.replace(' ', '\u00a0') ?? (onCard ? 'On a microSD card' : null)),
            row('Storage type', storageType(v.storage_type)),
            row('Card slot', card && speedClass ? `${card}, ${speedClass}` : card),
        ]),
        flags: only([!card ? flag('Card slot', v.storage_expandable) : null]),
    };
}

/* ---------- battery ---------- */
const PORT: Record<string, string> = { usb_c: 'USB-C', micro_usb: 'Micro USB', mini_usb: 'Mini USB', barrel_dc: 'Round plug', proprietary: 'Its own plug' };
const SPOT: Record<string, string> = { top: 'on top', bottom: 'at the bottom', side: 'on the side', back: 'at the back', left: 'on the left', right: 'on the right' };

function batteryBox(v: Row): SpecBox {
    const mah = num(v.battery_capacity_mah), wh = num(v.battery_capacity_wh), watts = num(v.charging_speed_w);
    const ports = list(v.charge_port).filter((p) => p !== 'none');
    const where = list(v.charge_port_positions).length ? list(v.charge_port_positions) : v.charge_port_position && v.charge_port_position !== 'multiple' ? [String(v.charge_port_position)] : [];
    const port = ports.map((p) => (p === 'usb_c' && Number(v.charge_port_count) > 1 ? `${v.charge_port_count} × USB-C` : PORT[p] ?? p)).join(' + ');
    const spot = [...new Set(where)].map((p) => SPOT[p]).filter(Boolean);
    const big = mah ? unit(thousands(mah), 'mAh') : wh ? unit(trim(wh, 2), 'Wh') : null;
    return {
        key: 'battery',
        icon: 'battery',
        name: 'Battery',
        big,
        short: watts ? `Charges at ${unit(trim(watts), 'W')}` : ports.includes('usb_c') ? 'Charges over USB-C' : v.battery_swappable === true ? 'You can swap it' : null,
        rows: only([
            row('Energy', mah && wh ? unit(trim(wh, 2), 'Wh') : null),
            row('Type', text(v.battery_type) || null),
            row('Charging', watts && unit(trim(watts), 'W')),
            row('Port', port ? comma(port, spot.length ? joinAnd(spot) : null) : null),
        ]),
        flags: only([flag('Swappable', v.battery_swappable)]),
    };
}

/* ---------- system, games ---------- */
const OS: Record<string, string> = { android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS' };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function released(v: Row): string | null {
    const m = text(v.release_date).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    if (v.release_date_precision === 'year') return m[1];
    const month = `${MONTHS[Number(m[2]) - 1]}\u00a0${m[1]}`;
    return v.release_date_precision === 'day' ? `${Number(m[3])}\u00a0${MONTHS[Number(m[2]) - 1].slice(0, 3)}\u00a0${m[1]}` : month;
}

/** What an original console takes, from the free text ("UMD Drive", "Gameboy Advance, DS"). */
function gamesOf(c: Row, v: Row): { big: string; short: string | null } | null {
    if (c.device_category !== 'legacy' && c.device_category !== 'fpga') return null;
    const t = text(c.supported_cartridge_types);
    if (/umd|psp/i.test(t) || /^PSP System/i.test(text(v.ui_skin))) return { big: 'UMD discs', short: null };
    if (!t) return null;
    if (c.device_category === 'fpga') return { big: 'Real cartridges', short: t.split(/,| and /)[0].trim() };
    const kinds = t.split(',').map((x) => x.trim().replace(/^gameboy/i, 'Game Boy')).filter(Boolean);
    return { big: `${joinAnd(kinds.map((k) => k.replace(/^Game Boy Advance$/, 'GBA')))} games`, short: null };
}

function systemBox(c: Row, v: Row, withConnections: SpecBox | null): SpecBox {
    const family = text(v.os_family);
    const version = text(v.os_version).replace(/\.0$/, '');
    const own = family === 'proprietary' || !OS[family];
    const skin = text(v.ui_skin) || null;
    const second = OS[text(v.os_secondary_family)] ?? null, secondVersion = text(v.os_secondary_version);
    const games = gamesOf(c, v);
    const brand = text(c.manufacturer?.name);
    const model = text(v.model_no);
    // Gyro, microphones, fingerprint and sticks have their own rows.
    const sensors = text(v.sensors).split(',').map((s) => s.trim()).filter((s) => s && !/gyro|microphone|fingerprint|hall|camera/i.test(s))
        .map((s) => s.replace(/^(three|3) axis accelerometer$/i, 'Accelerometer'));
    const cam = text(v.camera_specs);
    const camera = /front facing/i.test(cam) ? 'Front' : /dual rear/i.test(cam) ? 'Front and two at the back' : /fron.*(back|rear)/i.test(cam) ? 'Front and back'
        : /IR camera/i.test(text(v.sensors)) ? 'Infrared, for sign-in' : null;
    const date = released(v);
    const base: SpecBox = {
        key: games ? 'games' : 'system',
        icon: games ? 'games' : family === 'windows' || family === 'steamos' ? 'window' : 'system',
        name: games ? 'Games' : 'System',
        big: games?.big ?? (own ? (family === 'proprietary' && brand ? `${brand}’s own` : null) : [OS[family], version].filter(Boolean).join('\u00a0')),
        short: withConnections ? comma(withConnections.big, withConnections.short) : date ? `${c.release_status === 'upcoming' ? 'Coming' : 'Out since'} ${date}` : null,
        rows: only([
            row('Takes', c.device_category === 'fpga' && games ? joinAnd(text(c.supported_cartridge_types).split(/,\s*(?:and )?| and /).map((x) => x.trim()).filter(Boolean)) : null),
            row('Released', date),
            row('Software', skin ? skin.replace(/^(PSP|Vita) System Software/, '$1 system').replace(/^(Nintendo .+) System Software/, '$1 system') : null),
            row('Second system', second && secondVersion ? (/^\d/.test(secondVersion) ? `${second} ${secondVersion}` : `${second} (${secondVersion})`) : second ?? (secondVersion || null)),
            row('Model number', model && model !== text(v.variant_name) && !/_/.test(model) && !/^(SD|D)\d+$/.test(model) ? model : null),
            row('Camera', camera),
            row('Sensors', sensors.length ? sensors.join(', ') : null),
        ]),
        flags: only([flag('Fingerprint reader', v.has_fingerprint)]),
        href: !games && OS[family] ? facet('os', family) : null,
    };
    if (!withConnections) return base;
    const wifi = withConnections.big;
    return {
        ...base,
        rows: [...base.rows, ...only([row('Wi-Fi', wifi?.replace(/^Wi-Fi\s*/, '') || (wifi === 'Wi-Fi' ? 'Yes' : null))]), ...withConnections.rows],
        flags: [...base.flags, ...withConnections.flags],
    };
}

/* ---------- connections ---------- */
/** "6E", "WiFi 6E", "802.11ac" and "bgn" all become "Wi-Fi 6E", "Wi-Fi 5", "Wi-Fi 4". */
function wifiOf(raw: string): { big: string; note: string | null } | null {
    if (!raw) return null;
    if (/^no(ne)?$/i.test(raw)) return { big: 'No Wi-Fi', note: null };
    if (/dongle/i.test(raw)) return { big: 'Wi-Fi', note: 'With a dongle' };
    const gen = raw.match(/^(?:wi-?fi\s*)?([4-7]E?)\b/i)?.[1];
    if (gen) return { big: `Wi-Fi\u00a0${gen.toUpperCase()}`, note: null };
    if (/ac/i.test(raw)) return { big: 'Wi-Fi\u00a05', note: null };
    if (/n$/i.test(raw)) return { big: 'Wi-Fi\u00a04', note: null };
    const std = raw.match(/b\/g|\bb$|11b/i) ? (/g/i.test(raw) ? '802.11b/g' : '802.11b') : null;
    return { big: 'Wi-Fi', note: std ?? (/2\.4/.test(raw) ? '2.4 GHz' : null) };
}

function videoOut(raw: string): string | boolean | null {
    if (!raw) return null;
    if (/^no(ne)?$/i.test(raw)) return false;
    if (/vitadock/i.test(raw)) return 'With a VitaDock';
    const res = raw.match(/4k|1080p|720p/i)?.[0].replace(/4k/i, '4K');
    const dock = /via dock/i.test(raw);
    const plugs = only([
        /usb-?c/i.test(raw) && 'USB-C', /displayport/i.test(raw) && !/usb-?c/i.test(raw) && 'DisplayPort',
        /micro[- ]?hdmi/i.test(raw) && 'Micro HDMI', /mini[- ]?hdmi/i.test(raw) && 'Mini HDMI',
        dock && 'HDMI on the dock', /\bav out/i.test(raw) && 'an AV cable',
    ]);
    const over = plugs.length ? `over ${joinAnd(plugs)}` : null;
    if (dock) return 'HDMI on the dock';
    return res ? [res, over].filter(Boolean).join(' ') : over ? upper(over) : raw;
}

const SPEAKER_SPOT: Record<string, string> = { front: 'in front', bottom: 'at the bottom', rear: 'at the back', top: 'on top', side: 'on the sides', front_side: 'in front and on the sides', internal: 'inside' };

function connectionsBox(v: Row): SpecBox {
    const wifi = wifiOf(text(v.wifi_specs));
    const btRaw = text(v.bluetooth_specs);
    const bt = btRaw.match(/bluetooth\S*\s*([\d.]+)/i)?.[1] ?? btRaw.match(/^[\d.]+$/)?.[0] ?? null;
    const btVersion = bt ? (/\./.test(bt) ? bt : `${bt}.0`) : null;
    const video = videoOut(text(v.video_out));
    const cell = text(v.cellular_connectivity);
    const other = text(v.other_connectivity);
    const audio = text(v.audio_tech).split(',').map((s) => s.trim()).filter((s) => s && !/microphone|3\.5\s*mm|noise/i.test(s))
        .map((s) => s.replace(/^USB-C Audio Out$/i, 'Over USB-C').replace(/^Hi-Res certification.*$/i, 'Hi-Res'));
    const ports = text(v.ports);
    const speakers = v.speaker_config ? comma(upper(String(v.speaker_config)), SPEAKER_SPOT[v.speaker_placement] ?? null) : null;
    const jackSpot = v.has_headphone_jack === true ? SPOT[v.headphone_jack_position] : null;
    return {
        key: 'connections',
        icon: 'wifi',
        name: 'Connections',
        big: wifi?.big ?? (btVersion ? `Bluetooth\u00a0${btVersion}` : btRaw && !/^no$/i.test(btRaw) ? 'Bluetooth' : v.speaker_config ? `${upper(String(v.speaker_config))} sound` : null),
        short: wifi ? (btVersion ? `Bluetooth\u00a0${btVersion}` : wifi.note) : null,
        rows: only([
            row('Wi-Fi type', wifi?.note),
            row('Bluetooth', btVersion),
            row('Mobile data', cell && !/^none$/i.test(cell) ? cell.replace(' LTE', '') : null),
            row('Video out', typeof video === 'string' ? video : null),
            row('USB', ports.match(/USB\s*(3\.\d)/i)?.[1] ?? other.match(/USB-A 3\.2/i)?.[0] ?? null),
            row('Extra port', /XG Mobile/i.test(ports) ? 'ROG XG Mobile' : /link cable/i.test(other) ? 'GBA link cable' : null),
            row('Speakers', speakers ?? (text(v.audio_speakers) || null)),
            row('Sound', audio.length ? audio.join(', ') : null),
            row('Headphone jack', jackSpot ? upper(jackSpot) : null),
        ]),
        flags: only([
            btRaw && !btVersion && (wifi || /^no$/i.test(btRaw)) ? { label: 'Bluetooth', yes: !/^no$/i.test(btRaw) } : null,
            video === false && { label: 'Video out', yes: false },
            /USB-C OTG/i.test(other) && { label: 'USB accessories', yes: true },
            /\bNFC\b/i.test(other) && { label: 'NFC', yes: true },
            /\bIR(DA)?\b/i.test(other) && { label: 'Infrared', yes: true },
            /\bGPS\b/i.test(other) && { label: 'GPS', yes: true },
            jackSpot ? null : flag('Headphone jack', v.has_headphone_jack),
            flag('Microphone', v.has_microphone),
        ]),
    };
}

/** The eight boxes for one configuration of one console. */
/** A new console starts with "no" saved for a few switches. When a box holds nothing else,
 *  that "no" is a default nobody checked, so the box says "Not known yet" instead. */
const checked = (b: SpecBox): SpecBox => (b.big || b.rows.length > 0 ? b : { ...b, flags: b.flags.filter((f) => f.yes) });

export function specSheet(c: Row, v: Row): SpecBox[] {
    const two = !!num(v.second_screen_size);
    const main = screenBox({
        key: 'screen', name: two ? 'Main screen' : 'Screen', inch: v.screen_size_inch, type: v.display_type, x: v.screen_resolution_x, y: v.screen_resolution_y,
        hz: v.refresh_rate_hz, nits: v.brightness_nits, ppi: v.ppi, ratio: v.aspect_ratio, lens: v.lens_material, laminated: v.lens_laminated, tech: v.display_tech,
        touch: v.touchscreen, part: two ? 'top' : null,
    });
    const size = sizeBox(v, /clamshell/i.test(text(c.form_factor)));
    const connections = connectionsBox(v);
    if (!two) return [main, controlsBox(v), chipBox(v), size, memoryBox(v), batteryBox(v), systemBox(c, v, null), connections].map(checked);
    const second = screenBox({
        key: 'screen2', name: '2nd screen', inch: v.second_screen_size, type: v.second_screen_display_type, x: v.second_screen_resolution_x, y: v.second_screen_resolution_y,
        hz: v.second_screen_refresh_rate, nits: v.second_screen_nits, ppi: v.second_screen_ppi, ratio: v.second_screen_aspect_ratio, lens: v.second_screen_lens,
        laminated: v.second_screen_lens_laminated, tech: /bottom/i.test(text(v.display_tech)) ? v.display_tech : v.second_screen_tech, touch: v.second_screen_touch, part: 'bottom',
    });
    return [main, second, controlsBox(v), chipBox(v), size, memoryBox(v), batteryBox(v), systemBox(c, v, connections)].map(checked);
}
