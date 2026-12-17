'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { updateConsoleVariant } from '../../app/actions';
import { fetchVariantValueLists, fetchChipList, addChip, type VariantListColumn, type AdminChip } from '../../app/actions/admin-hub';
import { tierLabel } from '../../lib/chips/tier';
import { aspectRatioOf, ppiOf } from '../../lib/utils/aspect-ratio';
import { ConsoleVariantSchema, VariantInputProfileSchema, type ConsoleVariant } from '../../lib/types';
import {
    TextInput, TextArea, NumberInput, Select, Segmented, TriState, Switch, Chips, DateField, Clusters, ComboInput, Field,
    type Cluster, type DatePrecision, type Option,
} from './kit/fields';
import { ImageField } from './kit/ImageField';
import { Section, Group, type SaveState } from './kit/layout';
import { EmulationForm } from './EmulationForm';
import { CORE_NAMES, CORE_YEARS } from '../../lib/config/cpu-cores';
import { useLatest, useSaveQueue } from '@/lib/hooks/useSaveQueue';

/**
 * One configuration's hardware, in the order the console page shows it (Platform,
 * Silicon, Memory, Display, Input, Connectivity, Power, Chassis, Audio), with the
 * variant's own basics first and emulation grades last.
 *
 * Each field saves on its own when committed. Derived columns ride along with the field
 * they come from: cpu_cores with the clusters, PPI and
 * aspect ratio with the screen size and resolution. Input fields live in a second
 * table (variant_input_profile) and are routed there.
 */

const SHAPE = (ConsoleVariantSchema as any).shape as Record<string, unknown>;
const PROFILE_KEYS = new Set(Object.keys(VariantInputProfileSchema.shape));

/* ---------- option lists ---------- */

const WORDS: Record<string, string> = {
    android: 'Android', linux: 'Linux', steamos: 'SteamOS', windows: 'Windows', proprietary: 'Own system', other: 'Other',
    arm64: 'ARM 64-bit', arm32: 'ARM 32-bit', x86_64: 'x86-64',
    usb_c: 'USB-C', micro_usb: 'Micro-USB', mini_usb: 'Mini-USB', barrel_dc: 'Barrel DC', none: 'None',
    microsd: 'microSD', sd: 'SD', memory_stick: 'Memory Stick', cfexpress: 'CFexpress', m2_2230: 'M.2 2230', m2_2242: 'M.2 2242',
    external_ssd: 'External SSD', mini_ssd: 'Mini SSD',
    tempered_glass: 'Tempered glass', gorilla_glass: 'Gorilla Glass', plastic: 'Plastic',
    tmr: 'TMR', hall: 'Hall effect', front_side: 'Front and side', nintendo: 'Nintendo (A right)', xbox: 'Xbox (A bottom)',
    playstation: 'PlayStation', unknown: 'Unknown',
};
const word = (v: string) => WORDS[v] ?? (v.charAt(0).toUpperCase() + v.slice(1).replace(/_/g, ' '));
const opts = (vs: string[]): Option[] => vs.map(v => ({ value: v, label: word(v) }));
/* 'proprietary' reads 'Own system' for an OS; for a port or a card slot it means its own plug or card. */
const partOpts = (vs: string[]): Option[] => vs.map(v => ({ value: v, label: v === 'proprietary' ? 'Own type' : word(v) }));
/* Rows saved before these became pick-several lists hold a single string. */
const asList = (v: unknown): string[] => (Array.isArray(v) ? v : v ? [String(v)] : []);

const OS = opts(['android', 'linux', 'steamos', 'windows', 'proprietary', 'other']);
const TECH = opts(['membrane', 'microswitch', 'mechanical', 'hall', 'tmr', 'potentiometer', 'spring', 'optical', 'unknown']);
/* Sticks only: capacitive (touch-sensing) sticks, as on the OneXFly Apex. */
const STICK_TECH = opts(['hall', 'tmr', 'potentiometer', 'capacitive', 'unknown']);
const PLACE = opts(['left', 'right', 'center', 'top', 'bottom', 'unknown']);
/* Starter lists for the typed pick lists. Whatever is already saved in the database is
 * added to these when the editor opens, so a new value typed once is offered next time. */
const LISTS: Record<VariantListColumn, string[]> = {
    display_type: ['IPS LCD', 'LTPS LCD', 'OLED', 'AMOLED', 'TN LCD', 'VA LCD', 'TFT LCD', 'Mini-LED', 'Micro-LED'],
    second_screen_display_type: ['IPS LCD', 'OLED', 'AMOLED', 'TFT LCD', 'TN LCD'],
    ram_type: ['LPDDR4', 'LPDDR4X', 'LPDDR5', 'LPDDR5X', 'DDR3', 'DDR4', 'DDR5', 'SDRAM'],
    storage_type: ['eMMC', 'UFS 2.2', 'UFS 3.1', 'UFS 4.0', 'NVMe SSD', 'microSD only', 'Cartridge'],
    wifi_specs: ['None', 'Wi-Fi 4', 'Wi-Fi 5', 'Wi-Fi 6', 'Wi-Fi 6E', 'Wi-Fi 7'],
    bluetooth_specs: ['None', '4.2', '5.0', '5.1', '5.2', '5.3', '5.4'],
    cellular_connectivity: ['None', '2G', '3G', '4G LTE', '5G'],
    video_out: ['None', 'USB-C DisplayPort', 'Mini HDMI', 'Micro HDMI', 'HDMI'],
    battery_type: ['Li-ion', 'Li-polymer', 'AA', 'AAA', 'NiMH pack'],
    body_material: ['Plastic', 'Aluminium', 'Magnesium alloy', 'Plastic and metal'],
};
const merged = (base: string[], seen: string[] = []) => {
    const out = [...base];
    for (const v of seen) if (!out.some(o => o.toLowerCase() === v.toLowerCase())) out.push(v);
    return out;
};
const slugify = (v: string) => v.toLowerCase().replace(/\+/g, ' plus ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const SOC_VENDORS = ['Qualcomm', 'MediaTek', 'Unisoc', 'Rockchip', 'Allwinner', 'Amlogic', 'AMD', 'Intel', 'Ingenic',
    'Actions Semiconductor', 'SigmaStar', 'Broadcom', 'Samsung', 'Apple', 'NVIDIA', 'Other'];
const GPU_VENDORS = ['Qualcomm', 'ARM', 'AMD', 'Intel', 'NVIDIA', 'Imagination', 'Broadcom', 'Other'];
/** The chip list for the picker, narrowed to the chosen maker. "Other" lists chips from
 *  makers outside SOC_VENDORS (and ones with no maker yet). A name not on the list can
 *  still be typed: it is added as a new chip. */
const chipOptions = (chips: { name: string; maker: string | null }[], vendor: string | null | undefined): string[] => {
    if (!vendor) return chips.map(x => x.name);
    if (vendor === 'Other') return chips.filter(x => !x.maker || !SOC_VENDORS.includes(x.maker)).map(x => x.name);
    return chips.filter(x => x.maker === vendor).map(x => x.name);
};
const seg = (vs: string[]) => vs.map(v => ({ value: v, label: word(v) }));

const GB = [{ label: 'GB', factor: 1024 }, { label: 'MB', factor: 1 }];
const STORAGE = [{ label: 'TB', factor: 1024 * 1024 }, { label: 'GB', factor: 1024 }, { label: 'MB', factor: 1 }, { label: 'KB', factor: 1 / 1024 }];
const CLOCK = [{ label: 'GHz', factor: 1000 }, { label: 'MHz', factor: 1 }];

const SECOND_SCREEN_KEYS = ['second_screen_size', 'second_screen_resolution_x', 'second_screen_resolution_y',
    'second_screen_refresh_rate', 'second_screen_nits', 'second_screen_display_type'];
const COLOUR_FAMILIES = ['Black', 'White', 'Grey', 'Retro grey', 'Transparent', 'Purple', 'Blue', 'Red', 'Green', 'Yellow', 'Orange', 'Pink', 'Other'];
/* One pick for speakers, saved into both of the old columns so nothing reading them changes. */
const SPEAKERS: { value: string; label: string; count: number; config: string | null }[] = [
    { value: 'none', label: 'None', count: 0, config: null },
    { value: 'mono', label: 'Mono', count: 1, config: 'mono' },
    { value: 'stereo', label: 'Stereo', count: 2, config: 'stereo' },
    { value: 'four', label: 'Four speakers', count: 4, config: 'surround' },
];
const speakerPick = (count: unknown, config: unknown): string | null => {
    const n = count == null ? null : Number(count);
    if (n === 0) return 'none';
    if (n === 4 || config === 'surround') return 'four';
    if (n === 2 || config === 'stereo') return 'stereo';
    if (n === 1 || config === 'mono') return 'mono';
    return null;
};
const COOLING_PARTS = [
    { value: 'cooling_heatsink', label: 'Heatsink' }, { value: 'cooling_heatpipe', label: 'Heat pipe' },
    { value: 'cooling_vapor_chamber', label: 'Vapour chamber' }, { value: 'cooling_vents', label: 'Vents' },
];

/* ---------- section keys, for the filled counters ---------- */

const SECTIONS: Record<string, string[]> = {
    basics: ['variant_name', 'release_date', 'price_launch_usd'],
    platform: ['os_family', 'os_version', 'ui_skin'],
    silicon: ['soc_vendor', 'soc_name', 'cpu_clusters', 'cpu_arch', 'cpu_clock_max_mhz', 'gpu_vendor', 'gpu_name', 'gpu_clock_mhz', 'vulkan_support'],
    memory: ['ram_mb', 'ram_type', 'storage_mb', 'storage_type'],
    display: ['screen_size_inch', 'display_type', 'screen_resolution_x', 'screen_resolution_y', 'refresh_rate_hz', 'brightness_nits', 'lens_material'],
    input: ['dpad_shape', 'face_button_count', 'stick_count', 'stick_tech', 'trigger_type'],
    connectivity: ['wifi_specs', 'bluetooth_specs', 'video_out'],
    power: ['battery_capacity_mah', 'charge_port', 'charging_speed_w', 'cooling_type'],
    chassis: ['width_mm', 'height_mm', 'depth_mm', 'weight_g', 'body_material', 'color_tags'],
    audio: ['speaker_count', 'has_gyro', 'has_rumble'],
};
const filled = (v: unknown) => !(v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0));

function flatten(v: ConsoleVariant): Record<string, any> {
    let profile: any = (v as any).variant_input_profile;
    if (Array.isArray(profile)) profile = profile[0];
    return { ...v, ...(profile || {}) };
}

export default function VariantEditor({ variant, onStatus, narrow = false }: {
    variant: ConsoleVariant;
    onStatus: (state: SaveState, message?: string) => void;
    narrow?: boolean;
}) {
    const router = useRouter();
    const [d, setD] = useState<Record<string, any>>(() => flatten(variant));
    const [err, setErr] = useState<Record<string, string | undefined>>({});
    const [open, setOpen] = useState<Record<string, boolean>>({});
    const [secondScreen, setSecondScreen] = useState(() => SECOND_SCREEN_KEYS.some(k => filled(flatten(variant)[k])));
    const [dualBoot, setDualBoot] = useState(() => filled(flatten(variant).os_secondary_family));
    const [slugOpen, setSlugOpen] = useState(false);
    const [seen, setSeen] = useState<Partial<Record<VariantListColumn | 'cpu_core' | 'gpu_name', string[]>>>({});
    useEffect(() => { fetchVariantValueLists().then(setSeen).catch(() => {}); }, []);
    const [chips, setChips] = useState<AdminChip[]>([]);
    useEffect(() => { fetchChipList().then(setChips).catch(() => {}); }, []);
    // The newest values, for a second edit that lands before React re-renders.
    const latest = useLatest(() => d);
    useEffect(() => { latest.set(d); }, [d, latest]);
    const enqueue = useSaveQueue();

    // Start over from the saved variant when the page sends a fresh one.
    const [seenVariant, setSeenVariant] = useState(variant);
    if (variant !== seenVariant) { setSeenVariant(variant); setD(flatten(variant)); }

    /** Save a set of fields: validate them, add what is derived from them, route input fields to their table. */
    const commit = (patch: Record<string, any>) => {
        const prev = latest.get();
        const next = { ...prev, ...patch };
        const out: Record<string, any> = { ...patch };

        if ('cpu_clusters' in patch) {
            const total = (patch.cpu_clusters as Cluster[] | null ?? []).reduce((s, c) => s + (Number(c?.count) || 0), 0);
            out.cpu_cores = total > 0 ? total : null;
        }
        if ('variant_name' in patch && !prev.slug && patch.variant_name) out.slug = slugify(String(patch.variant_name)) || null;
        const screen = (size: string, x: string, y: string, ppiKey: string, ratioKey: string) => {
            if (![size, x, y].some(k => k in patch)) return;
            const oldAuto = aspectRatioOf(Number(prev[x]), Number(prev[y]));
            out[ppiKey] = ppiOf(Number(next[x]), Number(next[y]), Number(next[size]));
            // The ratio follows the resolution unless someone typed their own over it.
            if (!prev[ratioKey] || prev[ratioKey] === oldAuto) out[ratioKey] = aspectRatioOf(Number(next[x]), Number(next[y]));
        };
        screen('screen_size_inch', 'screen_resolution_x', 'screen_resolution_y', 'ppi', 'aspect_ratio');
        screen('second_screen_size', 'second_screen_resolution_x', 'second_screen_resolution_y', 'second_screen_ppi', 'second_screen_aspect_ratio');

        // Validate through the same schema the database writes go through.
        const keys = Object.keys(out).filter(k => k in SHAPE);
        const parsed = (ConsoleVariantSchema as any).pick(Object.fromEntries(keys.map(k => [k, true]))).safeParse(out);
        if (!parsed.success) {
            const e: Record<string, string> = {};
            for (const i of parsed.error.issues) if (i.path[0]) e[String(i.path[0])] = i.message;
            setErr(p => ({ ...p, ...e }));
            onStatus('error', `Not saved: ${Object.values(e)[0] ?? 'check the field'}`);
            return;
        }
        const clean: Record<string, any> = {};
        // The schema turns an empty number into undefined, and undefined never reaches the
        // database (JSON drops it), so a cleared field silently kept its old value. Send
        // null instead: empty means unknown.
        for (const k of Object.keys(out)) clean[k] = k in SHAPE ? (parsed.data[k] === undefined ? null : parsed.data[k]) : out[k];

        const variantPart: Record<string, any> = {};
        const profilePart: Record<string, any> = {};
        for (const [k, v] of Object.entries(clean)) (PROFILE_KEYS.has(k) ? profilePart : variantPart)[k] = v === '' ? null : v;
        if (Object.keys(profilePart).length) {
            // NOT NULL in the database; a first write creates the row.
            profilePart.input_confidence = profilePart.input_confidence ?? next.input_confidence ?? 'unknown';
            variantPart.variant_input_profile = profilePart;
        }

        setErr(p => { const n = { ...p }; for (const k of Object.keys(patch)) delete n[k]; return n; });
        setD({ ...next, ...clean });
        latest.set({ ...next, ...clean });
        onStatus('saving');
        enqueue(async () => {
            const res = await updateConsoleVariant(variant.id, variantPart as any);
            if (!res.success) onStatus('error', `Not saved: ${res.message}`);
            else {
                onStatus('saved', res.message);
                // The tabs above show the name and which one is the default.
                if ('variant_name' in patch || 'is_default' in patch) router.refresh();
            }
        });
    };
    const c = (k: string) => (v: any) => commit({ [k]: v });

    /* Short builders, so the layout below reads like the form it draws. */
    const text = (k: string, label: string, p: { placeholder?: string; hint?: ReactNode; wide?: boolean; mono?: boolean } = {}) =>
        <TextInput key={k} label={label} value={d[k]} onCommit={c(k)} error={err[k]} {...p} />;
    const num = (k: string, label: string, p: { suffix?: string; units?: { label: string; factor: number }[]; integer?: boolean; hint?: ReactNode; placeholder?: string } = {}) =>
        <NumberInput key={k} label={label} value={d[k]} onCommit={c(k)} error={err[k]} {...p} />;
    const select = (k: string, label: string, options: (Option | string)[], hint?: ReactNode) =>
        <Select key={k} label={label} value={d[k] == null ? null : String(d[k])} onCommit={c(k)} options={options} error={err[k]} hint={hint} />;
    const pick = (k: string, label: string, values: string[], numeric = false, hint?: ReactNode) =>
        <Segmented key={k} label={label} value={d[k] == null ? null : String(d[k])} options={seg(values)} hint={hint}
            onCommit={(v) => commit({ [k]: v == null ? null : numeric ? Number(v) : v })} />;
    const tri = (k: string, label: string, hint?: ReactNode) => <TriState key={k} label={label} value={d[k]} onCommit={c(k)} hint={hint} />;
    const combo = (k: VariantListColumn, label: string, hint?: ReactNode) =>
        <ComboInput key={k} label={label} value={d[k]} onCommit={c(k)} options={merged(LISTS[k], seen[k])} error={err[k]} hint={hint} />;
    const toggles = (items: [string, string][]) => (
        <div className="col-span-full flex flex-wrap gap-x-8 gap-y-2">
            {items.map(([k, label]) => <Switch key={k} label={label} checked={!!d[k]} onCommit={c(k)} />)}
        </div>
    );
    const legacy = (k: string, what: string) => filled(d[k])
        ? <p className="col-span-full -mt-2 text-ds-caption text-fg-muted">Imported {what}: <span className="font-mono text-fg-secondary">{String(d[k])}</span></p>
        : null;

    const sec = (id: string, title: string, hint?: string) => ({
        id: `vs-${id}`, title, hint, narrow, open: !!open[id],
        onToggle: () => setOpen(p => ({ ...p, [id]: !p[id] })),
        ...(SECTIONS[id] ? { filled: SECTIONS[id].filter(k => filled(d[k])).length, total: SECTIONS[id].length } : {}),
    });

    /** Under the chip name: the chip's tier from the tier list, or what to do when it isn't on it. */
    const chipHint = (): ReactNode => {
        const chip = chips.find(x => x.id === d.chip_id);
        if (!d.soc_name) return 'Pick from the list. A new name adds a new chip to the tier list.';
        if (!chip) return chips.length ? 'Not linked to the tier list yet. Pick the chip again from the list to link it.' : null;
        const label = tierLabel(chip.tier);
        if (!label) return 'On the tier list, not rated yet. Its tier gets filled in later.';
        return `${label} on the chip tier list${chip.tier_basis === 'estimated' ? ' (estimated)' : ''}.`;
    };

    const cores = (Array.isArray(d.cpu_clusters) ? d.cpu_clusters : []).reduce((s: number, x: any) => s + (Number(x?.count) || 0), 0);

    return (
        <div>
            <Section {...sec('basics', 'Variant basics')}>
                {text('variant_name', 'Variant name', { placeholder: 'e.g. 8 GB / 128 GB' })}
                {text('model_no', 'Model number')}
                {slugOpen
                    ? text('slug', 'URL slug', { mono: true, hint: 'Changing it breaks links already shared to this configuration.' })
                    : <Field label="URL slug" aside={<button type="button" onClick={() => setSlugOpen(true)} className="font-mono text-ds-caption text-fg-muted hover:text-fg underline underline-offset-2">Edit</button>}
                        hint="Made from the variant name. Used in comparison links.">
                        <p className="h-10 flex items-center px-3 border border-line bg-surface-card font-mono text-ds-label text-fg-secondary truncate">
                            {d.slug ? <>…/{d.slug}</> : <span className="text-fg-muted">Fills in when the variant has a name</span>}
                        </p>
                    </Field>}
                <div className="md:pt-7"><Switch label="Default configuration" checked={!!d.is_default} onCommit={c('is_default')}
                    hint="The one shown first on the console page." /></div>
                <DateField label="Release date" date={d.release_date} precision={d.release_date_precision as DatePrecision}
                    onCommit={(v) => commit({ release_date: v.date, release_date_precision: v.date ? v.precision : null })} />
                {num('price_launch_usd', 'Launch price', { suffix: 'USD', hint: 'At release.' })}
                <ImageField label="Variant photo" value={d.image_url} onCommit={c('image_url')}
                    hint="Only if this configuration looks different (colour, screen). Otherwise the console photo is used." />
            </Section>

            <Section {...sec('platform', 'Platform', 'What it runs')}>
                {select('os_family', 'Operating system', OS)}
                {text('os_version', 'Version', { placeholder: 'e.g. 13' })}
                {text('ui_skin', 'Launcher or skin', { placeholder: 'e.g. MinUI, KDE Plasma' })}
                <span className="hidden md:block" />
                <div className="col-span-full pt-2 border-t border-line">
                    <Switch label="Dual boot" checked={dualBoot} onCommit={setDualBoot}
                        hint="Only if it ships with two systems or the maker supports a second one." />
                </div>
                {dualBoot && <>
                    {select('os_secondary_family', 'Second system', OS)}
                    {text('os_secondary_version', 'Second system version')}
                </>}
            </Section>

            <Section {...sec('silicon', 'Silicon', 'Chip, CPU and GPU')}>
                <Group title="Chip" />
                {select('soc_vendor', 'Chip maker', SOC_VENDORS)}
                <ComboInput label="Chip name" value={d.soc_name} options={chipOptions(chips, d.soc_vendor)} placeholder="e.g. Snapdragon G3x Gen 2" error={err.soc_name}
                    hint={chipHint()}
                    onCommit={async (v) => {
                        if (!v) { commit({ soc_name: null, chip_id: null }); return; }
                        const low = v.trim().toLowerCase();
                        let chip = chips.find(x => x.name.toLowerCase() === low || x.aliases?.some(a => a.toLowerCase() === low));
                        if (!chip) {
                            const res = await addChip(v, d.soc_vendor ?? null);
                            if (!res.success || !res.chip) { onStatus('error', `Chip not added: ${res.message ?? 'unknown error'}`); return; }
                            chip = res.chip;
                            setChips(p => [...p, res.chip!].sort((a, b) => a.name.localeCompare(b.name)));
                        }
                        const vendor = !d.soc_vendor && chip.maker && SOC_VENDORS.includes(chip.maker) ? { soc_vendor: chip.maker } : {};
                        commit({ soc_name: chip.name, chip_id: chip.id, ...vendor });
                    }} />
                {text('cpu_process_node', 'Process node', { placeholder: 'e.g. 4 nm' })}
                <span className="hidden md:block" />
                <Group title="CPU" />
                <Clusters label="CPU cores" value={d.cpu_clusters as Cluster[]} onCommit={c('cpu_clusters')}
                    cores={merged(CORE_NAMES, seen.cpu_core)} years={CORE_YEARS}
                    hint={`Fastest first. The year is when the core design came out, and fills in for known cores: a newer core beats a higher clock.${cores ? ` Total saved as ${cores} cores.` : ''}`} />
                {!cores && legacy('cpu_model', 'CPU text')}
                {pick('cpu_arch', 'Architecture', ['arm64', 'arm32', 'x86_64', 'other'])}
                {filled(d.cpu_architecture) ? text('cpu_architecture', 'Architecture detail', { placeholder: 'e.g. ARMv8.2-A', hint: 'Old imported text. Goes once every configuration has core rows.' }) : <span className="hidden md:block" />}
                {num('cpu_clock_min_mhz', 'Lowest clock', { units: CLOCK })}
                {num('cpu_clock_max_mhz', 'Top clock', { units: CLOCK })}
                {(d.cpu_arch === 'x86_64' || filled(d.cpu_threads)) && <>
                    {num('cpu_threads', 'Threads', { integer: true, hint: 'x86 chips only. On ARM it equals the cores.' })}
                    <span className="hidden md:block" />
                </>}
                <Group title="GPU" />
                {select('gpu_vendor', 'GPU maker', GPU_VENDORS)}
                <ComboInput label="GPU name" value={d.gpu_name} onCommit={c('gpu_name')} options={seen.gpu_name ?? []} placeholder="e.g. Adreno 740" error={err.gpu_name} />
                {text('gpu_architecture', 'GPU architecture', { placeholder: 'e.g. RDNA 3' })}
                {num('gpu_cores', 'GPU cores / CUs', { integer: true, hint: 'For AMD chips, enter the compute units (CUs). The site shows them as CUs.' })}
                {num('gpu_clock_min_mhz', 'Lowest GPU clock', { units: CLOCK })}
                {num('gpu_clock_mhz', 'Top GPU clock', { units: CLOCK, hint: 'Boost clock.' })}
                {num('gpu_teraflops', 'Teraflops', { suffix: 'TFLOPS', hint: 'Mostly for PC handhelds.' })}
                {text('vulkan_support', 'Vulkan', { placeholder: 'e.g. 1.3' })}
                {legacy('gpu_model', 'GPU text')}
            </Section>

            <Section {...sec('memory', 'Memory and storage')}>
                {num('ram_mb', 'RAM', { units: GB, integer: true })}
                {combo('ram_type', 'RAM type')}
                {num('ram_speed_mhz', 'RAM speed', { suffix: 'MT/s', integer: true })}
                <span className="hidden md:block" />
                {num('storage_mb', 'Storage', { units: STORAGE, hint: 'KB works for older devices.' })}
                {combo('storage_type', 'Storage type')}
                {toggles([['storage_expandable', 'Takes a memory card']])}
                {!!d.storage_expandable && <>
                    {pick('expansion_slot_count', 'Card slots', ['1', '2'], true)}
                    <Chips label="Card types" value={asList(d.expansion_card_type)} onCommit={c('expansion_card_type')}
                        options={partOpts(['microsd', 'sd', 'mini_ssd', 'm2_2230', 'm2_2242', 'cfexpress', 'memory_stick', 'external_ssd', 'proprietary'])} hint="Pick every kind of slot, e.g. microSD and mini SSD." />
                    {text('expansion_speed_class', 'Speed class', { placeholder: 'UHS-I, UHS-II' })}
                </>}
            </Section>

            <Section {...sec('display', 'Display')}>
                {num('screen_size_inch', 'Screen size', { suffix: 'inch' })}
                {combo('display_type', 'Panel')}
                {num('screen_resolution_x', 'Width', { suffix: 'px', integer: true })}
                {num('screen_resolution_y', 'Height', { suffix: 'px', integer: true, hint: d.ppi ? `${d.ppi} PPI, worked out for you` : undefined })}
                {text('aspect_ratio', 'Aspect ratio', { hint: 'Worked out from the resolution. Type over it if the spec sheet says otherwise.' })}
                {num('refresh_rate_hz', 'Refresh rate', { suffix: 'Hz', integer: true })}
                {num('brightness_nits', 'Brightness', { suffix: 'nits', integer: true })}
                {select('lens_material', 'Lens', opts(['tempered_glass', 'gorilla_glass', 'plastic', 'none']))}
                {text('display_tech', 'Display extras', { placeholder: 'VRR, HDR, sRGB coverage', wide: true })}
                {toggles([['touchscreen', 'Touchscreen'], ['lens_laminated', 'Laminated (no air gap)']])}
                <div className="col-span-full pt-2 border-t border-line">
                    <Switch label="Has a second screen" checked={secondScreen} onCommit={setSecondScreen}
                        hint="Off unless the device really has one. Turning it on shows the second screen's fields." />
                </div>
                {secondScreen && <>
                    {num('second_screen_size', 'Second screen size', { suffix: 'inch' })}
                    {combo('second_screen_display_type', 'Second panel')}
                    {num('second_screen_resolution_x', 'Second width', { suffix: 'px', integer: true })}
                    {num('second_screen_resolution_y', 'Second height', { suffix: 'px', integer: true, hint: d.second_screen_ppi ? `${d.second_screen_ppi} PPI` : undefined })}
                    {text('second_screen_aspect_ratio', 'Second aspect ratio')}
                    {num('second_screen_refresh_rate', 'Second refresh rate', { suffix: 'Hz', integer: true })}
                    {num('second_screen_nits', 'Second brightness', { suffix: 'nits', integer: true })}
                    {select('second_screen_lens', 'Second lens', opts(['tempered_glass', 'gorilla_glass', 'plastic', 'none']))}
                    {text('second_screen_tech', 'Second display extras', { wide: true })}
                    {toggles([['second_screen_touch', 'Second screen is touch'], ['second_screen_lens_laminated', 'Second screen laminated']])}
                </>}
            </Section>

            <Section {...sec('input', 'Input', 'Buttons, sticks and triggers')}>
                <Group title="D-pad" />
                <Segmented key="dpad_shape" label="Shape" value={d.dpad_shape ?? null}
                    options={[{ value: 'cross', label: 'Cross' }, { value: 'disc', label: 'Disc' }, { value: 'segmented', label: 'Split (four buttons)' }]}
                    hint="Split: four separate arrow buttons, like the Switch or the PSP."
                    onCommit={(v) => commit({ dpad_shape: v ?? null })} />
                {select('dpad_placement', 'Placement', PLACE)}
                {select('dpad_tech', 'Tech', TECH)}
                <span className="hidden md:block" />
                <Group title="Face buttons" />
                {pick('face_button_count', 'Count', ['2', '4', '6'], true)}
                {select('face_label_scheme', 'Layout', opts(['nintendo', 'xbox', 'playstation', 'generic', 'unknown']))}
                {select('face_button_tech', 'Tech', TECH)}
                <span className="hidden md:block" />
                <Group title="Sticks" />
                {pick('stick_count', 'Count', ['0', '1', '2'], true)}
                {select('stick_tech', 'Tech', STICK_TECH)}
                {pick('stick_layout', 'Layout', ['symmetric', 'asymmetric', 'centered'], false, 'Symmetric is PlayStation style, asymmetric is Xbox style.')}
                {pick('stick_placement', 'Sticks sit', ['top', 'bottom'], false, 'Above or below the D-pad and face buttons.')}
                {select('stick_cap', 'Cap', opts(['concave', 'convex', 'flat', 'domed', 'textured', 'unknown']))}
                <div className="md:pt-7"><Switch label="Sticks click in (L3 and R3)" checked={!!d.stick_clicks} onCommit={c('stick_clicks')} /></div>
                <Group title="Shoulders and triggers" />
                {pick('bumper_type', 'Bumpers', ['digital', 'analog'])}
                {select('bumper_tech', 'Bumper tech', TECH)}
                {pick('trigger_type', 'Triggers', ['none', 'digital', 'analog'], false, 'None when it only has L and R.')}
                {select('trigger_tech', 'Trigger tech', TECH)}
                {pick('trigger_layout', 'Layout', ['inline', 'stacked', 'shelf'])}
                <span className="hidden md:block" />
                <Group title="Extras" />
                {pick('back_button_count', 'Back buttons', ['0', '2', '4'], true)}
                {pick('touchpad_count', 'Touchpads', ['0', '1', '2'], true)}
                {text('system_buttons_text', 'System buttons', { placeholder: 'e.g. Start, Select, Home, Menu' })}
                <span className="hidden md:block" />
                {toggles([
                    ...(Number(d.touchpad_count) > 0 || d.touchpad_clickable ? [['touchpad_clickable', 'Touchpad clicks'] as [string, string]] : []),
                    ['has_keyboard', 'Has a keyboard'],
                ])}
                <TextArea label="Extra inputs" value={d.input_notes} onCommit={c('input_notes')} rows={3}
                    placeholder="Anything the fields above miss, e.g. a scroll wheel or clicky L2/R2" />
            </Section>

            <Section {...sec('connectivity', 'Connectivity')}>
                {combo('wifi_specs', 'Wi-Fi')}
                {combo('bluetooth_specs', 'Bluetooth')}
                {combo('cellular_connectivity', 'Mobile data')}
                {combo('video_out', 'Video out')}
                {text('other_connectivity', 'Other', { placeholder: 'e.g. infrared, NFC, link cable', wide: true })}
            </Section>

            <Section {...sec('power', 'Power and thermals')}>
                <Group title="Battery" />
                {num('battery_capacity_mah', 'Capacity', { suffix: 'mAh', integer: true })}
                {num('battery_capacity_wh', 'Capacity in watt-hours', { suffix: 'Wh' })}
                {combo('battery_type', 'Battery type', 'AA or AAA for devices that take shop batteries.')}
                {tri('battery_swappable', 'Swappable battery', 'A removable pack. Leave Unknown if not checked.')}
                <Group title="Charging" />
                <Chips label="Charge ports" value={asList(d.charge_port)} onCommit={c('charge_port')}
                    options={partOpts(['usb_c', 'barrel_dc', 'micro_usb', 'mini_usb', 'proprietary', 'none'])} hint="Pick every kind, e.g. USB-C and Barrel DC." />
                {pick('charge_port_count', 'USB-C ports', ['1', '2', '3'], true, 'How many USB-C ports in total (not counting a barrel plug).')}
                {num('charging_speed_w', 'Top charging speed', { suffix: 'W' })}
                <span className="hidden md:block" />
                <Chips label="Port positions" value={d.charge_port_positions} onCommit={c('charge_port_positions')}
                    options={opts(['top', 'bottom', 'left', 'right', 'back'])} hint="Pick every side that has one." />
                <Group title="Cooling" />
                {pick('cooling_type', 'Cooling', ['passive', 'active', 'hybrid'])}
                {pick('cooling_fan_count', 'Fans', ['0', '1', '2'], true)}
                {d.cpu_arch === 'x86_64' || filled(d.tdp_wattage) ? num('tdp_wattage', 'TDP', { suffix: 'W', hint: 'PC handhelds.' }) : null}
                <Chips label="Cooling parts" value={COOLING_PARTS.filter(p => d[p.value]).map(p => p.value)} options={COOLING_PARTS}
                    onCommit={(v) => commit(Object.fromEntries(COOLING_PARTS.map(p => [p.value, (v ?? []).includes(p.value)])))} />
            </Section>

            <Section {...sec('chassis', 'Chassis')}>
                {num('width_mm', 'Width', { suffix: 'mm' })}
                {num('height_mm', 'Height', { suffix: 'mm' })}
                {num('depth_mm', 'Thickness', { suffix: 'mm', hint: 'The body.' })}
                {num('depth_max_mm', 'Thickest point', { suffix: 'mm', hint: 'Optional. With grips, sticks or buttons.' })}
                {num('weight_g', 'Weight', { suffix: 'g' })}
                {combo('body_material', 'Body material')}
                <Chips label="Colour family" value={d.color_tags} onCommit={c('color_tags')} options={COLOUR_FAMILIES}
                    hint="Every colour it comes in. The Finder filters on these." />
                {text('available_colors', "Maker's colour names", { placeholder: 'e.g. Obsidian Black, Ice Soul White', wide: true, hint: 'Optional. Shown as written, not used for filtering.' })}
                <TextArea label="Other ports" value={d.ports} onCommit={c('ports')} rows={2}
                    placeholder="e.g. link cable, cartridge slot, Ethernet"
                    hint="Only ports without their own field. USB-C, video out and the headphone jack are covered elsewhere." />
            </Section>

            <Section {...sec('audio', 'Audio, sensors and rumble')}>
                <Group title="Sound" />
                <Segmented label="Speakers" value={speakerPick(d.speaker_count, d.speaker_config)} options={SPEAKERS}
                    onCommit={(v) => {
                        const s = SPEAKERS.find(x => x.value === v);
                        commit(s ? { speaker_count: s.count, speaker_config: s.config } : { speaker_count: null, speaker_config: null });
                    }} />
                {select('speaker_placement', 'Speaker placement', opts(['front', 'bottom', 'rear', 'top', 'side', 'front_side', 'internal']))}
                {text('audio_tech', 'Audio extras', { placeholder: 'e.g. Dolby Atmos, DTS:X' })}
                {toggles([['has_headphone_jack', 'Headphone jack'], ['has_microphone', 'Microphone']])}
                {!!d.has_headphone_jack && select('headphone_jack_position', 'Jack position', opts(['top', 'bottom', 'left', 'right', 'back']))}
                {!!d.has_headphone_jack && <span className="hidden md:block" />}
                <Group title="Sensors and rumble" />
                {tri('has_gyro', 'Gyroscope', 'Motion sensing.')}
                {tri('has_rumble', 'Rumble', 'Vibration you feel.')}
                {tri('has_fingerprint', 'Fingerprint reader')}
                {text('camera_specs', 'Cameras')}
                {text('sensors', 'Other sensors', { placeholder: 'e.g. light sensor, hall sensor for the lid', wide: true })}
            </Section>
            <Section {...sec('emulation', 'Emulation', 'Grades per system, saved as you pick')}>
                <div className="col-span-full">
                    <EmulationForm variantId={variant.id} onStatus={onStatus} narrow={narrow} />
                </div>
            </Section>
        </div>
    );
}
