'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { updateConsoleVariant } from '../../app/actions';
import { aspectRatioOf, ppiOf } from '../../lib/utils/aspect-ratio';
import { ConsoleVariantSchema, VariantInputProfileSchema, type ConsoleVariant } from '../../lib/types';
import {
    TextInput, TextArea, NumberInput, Select, Segmented, TriState, Switch, Chips, DateField, Clusters,
    type Cluster, type DatePrecision, type Option,
} from './kit/fields';
import { ImageField } from './kit/ImageField';
import { Section, Group, type SaveState } from './kit/layout';
import { EmulationForm } from './EmulationForm';

/**
 * One configuration's hardware, in the order the console page shows it (Platform,
 * Silicon, Memory, Display, Input, Connectivity, Power, Chassis, Audio), with the
 * variant's own basics first and emulation grades last.
 *
 * Each field saves on its own when committed. Derived columns ride along with the field
 * they come from: cpu_cores with the clusters, storage_gb with storage_mb, PPI and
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
    external_ssd: 'External SSD', microsd_plus_m2: 'microSD and M.2',
    tempered_glass: 'Tempered glass', gorilla_glass: 'Gorilla Glass', plastic: 'Plastic',
    tmr: 'TMR', hall: 'Hall effect', front_side: 'Front and side', nintendo: 'Nintendo (A right)', xbox: 'Xbox (A bottom)',
    playstation: 'PlayStation', unknown: 'Unknown',
};
const word = (v: string) => WORDS[v] ?? (v.charAt(0).toUpperCase() + v.slice(1).replace(/_/g, ' '));
const opts = (vs: string[]): Option[] => vs.map(v => ({ value: v, label: word(v) }));

const OS = opts(['android', 'linux', 'steamos', 'windows', 'proprietary', 'other']);
const TECH = opts(['membrane', 'microswitch', 'mechanical', 'hall', 'tmr', 'potentiometer', 'spring', 'optical', 'unknown']);
const PLACE = opts(['left', 'right', 'center', 'top', 'bottom', 'unknown']);
const PANELS = ['IPS LCD', 'LTPS LCD', 'OLED', 'AMOLED', 'TN LCD', 'VA LCD', 'Mini-LED', 'Micro-LED', 'TFT LCD'];
const SOC_VENDORS = ['Qualcomm', 'MediaTek', 'Unisoc', 'Rockchip', 'Allwinner', 'AMD', 'Intel', 'Ingenic',
    'Actions Semiconductor', 'SigmaStar', 'Broadcom', 'Samsung', 'Apple', 'NVIDIA', 'Other'];
const GPU_VENDORS = ['Qualcomm', 'ARM', 'AMD', 'Intel', 'NVIDIA', 'Imagination', 'Broadcom', 'Other'];
const seg = (vs: string[]) => vs.map(v => ({ value: v, label: word(v) }));

const GB = [{ label: 'GB', factor: 1024 }, { label: 'MB', factor: 1 }];
const STORAGE = [{ label: 'TB', factor: 1024 * 1024 }, { label: 'GB', factor: 1024 }, { label: 'MB', factor: 1 }];
const CLOCK = [{ label: 'GHz', factor: 1000 }, { label: 'MHz', factor: 1 }];

const SECOND_SCREEN_KEYS = ['second_screen_size', 'second_screen_resolution_x', 'second_screen_resolution_y',
    'second_screen_refresh_rate', 'second_screen_nits', 'second_screen_display_type'];

/* ---------- section keys, for the filled counters ---------- */

const SECTIONS: Record<string, string[]> = {
    basics: ['variant_name', 'release_date', 'price_launch_usd', 'price_avg_usd'],
    platform: ['os_family', 'os_version', 'ui_skin'],
    silicon: ['soc_vendor', 'soc_name', 'cpu_clusters', 'cpu_arch', 'cpu_clock_max_mhz', 'gpu_vendor', 'gpu_name', 'gpu_clock_mhz', 'vulkan_support'],
    memory: ['ram_mb', 'ram_type', 'storage_mb', 'storage_type'],
    display: ['screen_size_inch', 'display_type', 'screen_resolution_x', 'screen_resolution_y', 'refresh_rate_hz', 'brightness_nits', 'lens_material'],
    input: ['dpad_shape', 'dpad_tech', 'face_button_count', 'face_button_tech', 'stick_count', 'stick_tech', 'trigger_type', 'has_rumble'],
    connectivity: ['wifi_specs', 'bluetooth_specs', 'video_out'],
    power: ['battery_capacity_mah', 'charge_port', 'charging_speed_w', 'cooling_type'],
    chassis: ['width_mm', 'height_mm', 'depth_mm', 'weight_g', 'body_material'],
    audio: ['speaker_count', 'speaker_config', 'has_gyro'],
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
    const [open, setOpen] = useState<Record<string, boolean>>({ basics: true, platform: true, silicon: true });
    const [secondScreen, setSecondScreen] = useState(() => SECOND_SCREEN_KEYS.some(k => filled(flatten(variant)[k])));
    const dRef = useRef(d);
    dRef.current = d;
    const queue = useRef<Promise<void>>(Promise.resolve());

    useEffect(() => { setD(flatten(variant)); }, [variant]);

    /** Save a set of fields: validate them, add what is derived from them, route input fields to their table. */
    const commit = (patch: Record<string, any>) => {
        const prev = dRef.current;
        const next = { ...prev, ...patch };
        const out: Record<string, any> = { ...patch };

        if ('cpu_clusters' in patch) {
            const total = (patch.cpu_clusters as Cluster[] | null ?? []).reduce((s, c) => s + (Number(c?.count) || 0), 0);
            out.cpu_cores = total > 0 ? total : null;
        }
        if ('storage_mb' in patch) {
            const mb = Number(patch.storage_mb);
            out.storage_gb = patch.storage_mb && mb >= 1024 ? Math.round(mb / 1024) : null;
        }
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
        for (const k of Object.keys(out)) clean[k] = k in SHAPE ? (k in parsed.data ? parsed.data[k] : null) : out[k];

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
        onStatus('saving');
        queue.current = queue.current.then(async () => {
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

    const cores = (Array.isArray(d.cpu_clusters) ? d.cpu_clusters : []).reduce((s: number, x: any) => s + (Number(x?.count) || 0), 0);

    return (
        <div>
            <Section {...sec('basics', 'Variant basics')}>
                {text('variant_name', 'Variant name', { placeholder: 'e.g. 8 GB / 128 GB' })}
                {text('model_no', 'Model number')}
                {text('slug', 'URL slug', { mono: true, hint: 'Names this configuration in comparison links, e.g. 8gb-128gb.' })}
                <div className="md:pt-7"><Switch label="Default configuration" checked={!!d.is_default} onCommit={c('is_default')}
                    hint="The one shown first on the console page." /></div>
                <DateField label="Release date" date={d.release_date} precision={d.release_date_precision as DatePrecision}
                    onCommit={(v) => commit({ release_date: v.date, release_date_precision: v.date ? v.precision : null })} />
                <span className="hidden md:block" />
                {num('price_launch_usd', 'Launch price', { suffix: 'USD', hint: 'At release.' })}
                {num('price_avg_usd', 'Street price', { suffix: 'USD', hint: 'Typical today. Used for display and the buying guides.' })}
                <ImageField label="Variant photo" value={d.image_url} onCommit={c('image_url')}
                    hint="Only if this configuration looks different (colour, screen). Otherwise the console photo is used." />
            </Section>

            <Section {...sec('platform', 'Platform', 'What it runs')}>
                {select('os_family', 'Operating system', OS)}
                {text('os_version', 'Version', { placeholder: 'e.g. 13' })}
                {select('os_secondary_family', 'Second system (dual boot)', OS, 'Only if it ships dual boot or the maker supports it.')}
                {text('os_secondary_version', 'Second system version')}
                {text('os', 'System name', { hint: 'Only if it differs from the above, e.g. Linux (RetroPie).' })}
                {text('ui_skin', 'Launcher or skin', { placeholder: 'e.g. MinUI, KDE Plasma' })}
            </Section>

            <Section {...sec('silicon', 'Silicon', 'Chip, CPU and GPU')}>
                <Group title="Chip" />
                {select('soc_vendor', 'Chip maker', SOC_VENDORS)}
                {text('soc_name', 'Chip name', { placeholder: 'e.g. Snapdragon 8' })}
                {text('soc_gen', 'Generation', { placeholder: 'e.g. Gen 2', hint: 'Counts for more than clock speed.' })}
                {text('cpu_process_node', 'Process node', { placeholder: 'e.g. 4 nm' })}
                {legacy('soc', 'chip text')}
                <Group title="CPU" />
                <Clusters label="CPU cores" value={d.cpu_clusters as Cluster[]} onCommit={c('cpu_clusters')}
                    hint={`Fastest first. A newer core design beats a higher clock.${cores ? ` Total saved as ${cores} cores.` : ''}`} />
                {legacy('cpu_model', 'CPU text')}
                {pick('cpu_arch', 'Architecture', ['arm64', 'arm32', 'x86_64', 'other'])}
                {text('cpu_architecture', 'Architecture detail', { placeholder: 'e.g. ARMv8.2-A' })}
                {num('cpu_clock_min_mhz', 'Lowest clock', { units: CLOCK })}
                {num('cpu_clock_max_mhz', 'Top clock', { units: CLOCK })}
                {num('cpu_threads', 'Threads', { integer: true })}
                <span className="hidden md:block" />
                <Group title="GPU" />
                {select('gpu_vendor', 'GPU maker', GPU_VENDORS)}
                {text('gpu_name', 'GPU name', { placeholder: 'e.g. Adreno 740' })}
                {text('gpu_architecture', 'GPU architecture')}
                {num('gpu_cores', 'GPU cores', { integer: true })}
                {num('gpu_clock_min_mhz', 'Lowest GPU clock', { units: CLOCK })}
                {num('gpu_clock_mhz', 'Top GPU clock', { units: CLOCK, hint: 'Boost clock. Blank on a fixed-clock part.' })}
                {text('gpu_compute_units', 'Compute units')}
                {num('gpu_teraflops', 'Teraflops', { suffix: 'TFLOPS' })}
                {legacy('gpu_model', 'GPU text')}
                <Group title="Drivers and score" />
                {text('vulkan_support', 'Vulkan', { placeholder: 'e.g. 1.3' })}
                {text('gpu_driver', 'GPU driver', { placeholder: 'e.g. Turnip' })}
                {num('benchmark_score', 'AnTuTu score', { integer: true })}
                {text('performance_grade', 'Performance rating')}
            </Section>

            <Section {...sec('memory', 'Memory and storage')}>
                {num('ram_mb', 'RAM', { units: GB, integer: true })}
                {text('ram_type', 'RAM type', { placeholder: 'e.g. LPDDR5' })}
                {num('ram_speed_mhz', 'RAM speed', { suffix: 'MT/s', integer: true })}
                <span className="hidden md:block" />
                {num('storage_mb', 'Storage', { units: STORAGE, integer: true })}
                {text('storage_type', 'Storage type', { placeholder: 'e.g. UFS 3.1' })}
                {toggles([['storage_expandable', 'Takes a memory card']])}
                {!!d.storage_expandable && <>
                    {pick('expansion_slot_count', 'Card slots', ['1', '2'], true)}
                    {select('expansion_card_type', 'Card type', opts(['microsd', 'sd', 'memory_stick', 'cfexpress', 'm2_2230', 'm2_2242', 'external_ssd', 'microsd_plus_m2', 'proprietary']))}
                    {text('expansion_speed_class', 'Speed class', { placeholder: 'UHS-I, UHS-II' })}
                </>}
            </Section>

            <Section {...sec('display', 'Display')}>
                {num('screen_size_inch', 'Screen size', { suffix: 'inch' })}
                {select('display_type', 'Panel', PANELS)}
                {num('screen_resolution_x', 'Width', { suffix: 'px', integer: true })}
                {num('screen_resolution_y', 'Height', { suffix: 'px', integer: true, hint: d.ppi ? `${d.ppi} PPI, worked out for you` : undefined })}
                {text('aspect_ratio', 'Aspect ratio', { hint: 'Worked out from the resolution. Type over it if the spec sheet says otherwise.' })}
                {num('refresh_rate_hz', 'Refresh rate', { suffix: 'Hz', integer: true })}
                {num('brightness_nits', 'Brightness', { suffix: 'nits', integer: true })}
                {select('lens_material', 'Lens', opts(['tempered_glass', 'gorilla_glass', 'plastic', 'none']))}
                {text('display_tech', 'Display extras', { placeholder: 'VRR, sRGB, contrast', wide: true })}
                {toggles([['touchscreen', 'Touchscreen'], ['lens_laminated', 'Laminated (no air gap)']])}
                <div className="col-span-full pt-2 border-t border-line">
                    <Switch label="Has a second screen" checked={secondScreen} onCommit={setSecondScreen}
                        hint="Off unless the device really has one. Turning it on shows the second screen's fields." />
                </div>
                {secondScreen && <>
                    {num('second_screen_size', 'Second screen size', { suffix: 'inch' })}
                    {select('second_screen_display_type', 'Second panel', PANELS)}
                    {num('second_screen_resolution_x', 'Second width', { suffix: 'px', integer: true })}
                    {num('second_screen_resolution_y', 'Second height', { suffix: 'px', integer: true, hint: d.second_screen_ppi ? `${d.second_screen_ppi} PPI` : undefined })}
                    {text('second_screen_aspect_ratio', 'Second aspect ratio')}
                    {num('second_screen_refresh_rate', 'Second refresh rate', { suffix: 'Hz', integer: true })}
                    {num('second_screen_nits', 'Second brightness', { suffix: 'nits', integer: true })}
                    {text('second_screen_lens', 'Second lens')}
                    {text('second_screen_tech', 'Second display extras', { wide: true })}
                    {toggles([['second_screen_touch', 'Second screen is touch']])}
                </>}
            </Section>

            <Section {...sec('input', 'Input', 'Buttons, sticks and triggers')}>
                <Group title="D-pad" />
                {pick('dpad_shape', 'Shape', ['cross', 'disc', 'segmented'])}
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
                {pick('stick_layout', 'Layout', ['symmetric', 'asymmetric', 'centered'])}
                {select('stick_tech', 'Tech', TECH)}
                {select('stick_placement', 'Placement', PLACE)}
                {select('stick_cap', 'Cap', opts(['concave', 'convex', 'flat', 'domed', 'textured', 'unknown']))}
                <div className="md:pt-7"><Switch label="Sticks click in (L3 and R3)" checked={!!d.stick_clicks} onCommit={c('stick_clicks')} /></div>
                <Group title="Shoulders and triggers" />
                {pick('bumper_type', 'Bumpers', ['digital', 'analog'])}
                {select('bumper_tech', 'Bumper tech', TECH)}
                {pick('trigger_type', 'Triggers', ['digital', 'analog'])}
                {select('trigger_tech', 'Trigger tech', TECH)}
                {pick('trigger_layout', 'Layout', ['inline', 'stacked', 'shelf'])}
                <span className="hidden md:block" />
                <Group title="Extras" />
                {pick('back_button_count', 'Back buttons', ['0', '2', '4'], true)}
                {pick('touchpad_count', 'Touchpads', ['0', '1', '2'], true)}
                {tri('has_rumble', 'Rumble', 'Vibration you feel. Not the gyro.')}
                {select('system_button_set', 'System buttons', opts(['minimal', 'standard', 'extended', 'unknown']),
                    'Minimal is Start and Select, standard adds Home, extended adds function keys.')}
                {text('system_buttons_text', 'System buttons, as written', { placeholder: 'e.g. Start, Select, Home' })}
                <span className="hidden md:block" />
                {toggles([['touchpad_clickable', 'Touchpad clicks'], ['has_keyboard', 'Has a keyboard']])}
                <Group title="Source" />
                {pick('input_confidence', 'How sure', ['confirmed', 'inferred', 'unknown'])}
                <span className="hidden md:block" />
                <TextArea label="Input notes" value={d.input_notes} onCommit={c('input_notes')} rows={3} />
            </Section>

            <Section {...sec('connectivity', 'Connectivity')}>
                {text('wifi_specs', 'Wi-Fi', { placeholder: 'e.g. Wi-Fi 6' })}
                {text('bluetooth_specs', 'Bluetooth', { placeholder: 'e.g. 5.2' })}
                {text('cellular_connectivity', 'Mobile data')}
                {text('other_connectivity', 'Other', { placeholder: 'IR, NFC' })}
                {text('video_out', 'Video out', { placeholder: 'e.g. DisplayPort over USB-C, 4K 60', wide: true })}
            </Section>

            <Section {...sec('power', 'Power and thermals')}>
                <Group title="Battery" />
                {num('battery_capacity_mah', 'Capacity', { suffix: 'mAh', integer: true })}
                {num('battery_capacity_wh', 'Capacity in watt-hours', { suffix: 'Wh' })}
                {text('battery_type', 'Battery type', { placeholder: 'Li-Po, Li-Ion, AA' })}
                {tri('battery_swappable', 'Swappable battery', 'A removable pack. Leave Unknown if not checked.')}
                <Group title="Charging" />
                {select('charge_port', 'Charge port', opts(['usb_c', 'micro_usb', 'mini_usb', 'barrel_dc', 'proprietary', 'none']))}
                {pick('charge_port_count', 'Ports', ['1', '2', '3'], true)}
                {num('charging_speed_w', 'Top charging speed', { suffix: 'W' })}
                {text('charging_tech', 'Charging specs', { placeholder: 'e.g. USB-PD, 5V/1.5A' })}
                <Chips label="Port positions" value={d.charge_port_positions} onCommit={c('charge_port_positions')}
                    options={opts(['top', 'bottom', 'left', 'right', 'back'])} hint="Pick every side that has one." />
                <Group title="Cooling" />
                {pick('cooling_type', 'Cooling', ['passive', 'active', 'hybrid'])}
                {pick('cooling_fan_count', 'Fans', ['0', '1', '2'], true)}
                {num('tdp_wattage', 'TDP', { suffix: 'W' })}
                {text('cooling_solution', 'Cooling notes', { hint: 'Only for unusual setups the switches miss.' })}
                {toggles([['cooling_heatsink', 'Heatsink'], ['cooling_heatpipe', 'Heat pipe'], ['cooling_vapor_chamber', 'Vapour chamber'], ['cooling_vents', 'Vents']])}
            </Section>

            <Section {...sec('chassis', 'Chassis')}>
                {num('width_mm', 'Width', { suffix: 'mm' })}
                {num('height_mm', 'Height', { suffix: 'mm' })}
                {num('depth_mm', 'Thickness', { suffix: 'mm' })}
                {num('weight_g', 'Weight', { suffix: 'g' })}
                {text('body_material', 'Body material')}
                {text('available_colors', 'Colours', { placeholder: 'e.g. Black, Indigo' })}
                <TextArea label="Ports" value={d.ports} onCommit={c('ports')} rows={3}
                    hint="Every physical port. The charge port has its own fields under power." />
            </Section>

            <Section {...sec('audio', 'Audio and sensors')}>
                <Group title="Sound" />
                {pick('speaker_count', 'Speakers', ['0', '1', '2', '4'], true)}
                {pick('speaker_config', 'Sound', ['mono', 'stereo', 'surround'])}
                {select('speaker_placement', 'Speaker placement', opts(['front', 'bottom', 'rear', 'top', 'side', 'front_side', 'internal']))}
                {text('audio_tech', 'Audio extras', { placeholder: 'DTS, Dolby' })}
                {toggles([['has_headphone_jack', 'Headphone jack'], ['has_microphone', 'Microphone']])}
                {!!d.has_headphone_jack && select('headphone_jack_position', 'Jack position', opts(['top', 'bottom', 'left', 'right', 'back']))}
                {!!d.has_headphone_jack && <span className="hidden md:block" />}
                <Group title="Sensors" />
                {tri('has_gyro', 'Gyroscope', 'Motion sensing. Not rumble.')}
                {text('biometrics', 'Biometrics', { placeholder: 'Fingerprint, face unlock' })}
                {text('camera_specs', 'Cameras')}
                {text('sensors', 'Other sensors', { placeholder: 'Light sensor, accelerometer' })}
            </Section>

            <Section {...sec('emulation', 'Emulation', 'Grades per system, saved as you pick')}>
                <div className="col-span-full">
                    <EmulationForm variantId={variant.id} onStatus={onStatus} narrow={narrow} />
                </div>
            </Section>
        </div>
    );
}
