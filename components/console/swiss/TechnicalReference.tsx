
'use client';

import { ConsoleSpecs, ConsoleVariant } from '../../../lib/types';
import { formatInputEnum } from '../../../lib/utils/formatters';

import { createContext } from 'react';
const TechViewContext = createContext<'grid' | 'table' | 'ribbon'>('grid');

interface TechnicalReferenceProps {
    viewMode?: 'grid' | 'table' | 'ribbon';
    mergedSpecs: Partial<ConsoleSpecs> & Partial<ConsoleVariant>;
}


/* Tri-state, not two. `bool ? 'YES' : 'NO'` printed NO for every column nobody has filled
 * in yet, which is the same lie as an empty emulation cell reading "unplayable". Returning
 * null lets SpecRow drop the row entirely. */
const yesNo = (v: boolean | null | undefined) => (v === null || v === undefined ? null : v ? 'Yes' : 'No');

/** Title case for row labels: "Refresh rate" -> "Refresh Rate". Acronyms (PPI, SoC) stay. */
const titleLabel = (l: string) => l.split(' ')
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');

const ARCH: Record<string, string> = { arm64: 'ARM64', armv7: 'ARMv7', arm: 'ARM', x86_64: 'x86-64', x86: 'x86', mips: 'MIPS', riscv: 'RISC-V' };
const formatArch = (v: unknown): string | null => (v ? ARCH[String(v).toLowerCase()] ?? String(v) : null);
/** "4" -> "4 nm"; leaves "4nm" or "4 nm" alone. */
const withUnit = (v: unknown, unit: string): string | null => {
    if (v === null || v === undefined || v === '') return null;
    const t = String(v).trim();
    return /^\d+(\.\d+)?$/.test(t) ? `${t} ${unit}` : t;
};

const SpecRow = ({ label, value, unit }: { label: string, value: string | number | undefined | null | React.ReactNode, unit?: string | null }) => {
    if (value === undefined || value === null || value === '' || value === false) return null;
    // Some text columns hold "true"/"false" (Biometrics). A "no" row says nothing, so it goes.
    if (typeof value === 'string' && /^(false|none|n\/a)$/i.test(value.trim())) return null;
    if (value === true || (typeof value === 'string' && /^true$/i.test(value.trim()))) value = 'Yes';
    // "android 13" -> "Android 13". Only plain strings that start lowercase.
    if (typeof value === 'string' && /^[a-z]/.test(value)) value = value.charAt(0).toUpperCase() + value.slice(1);
    return (
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-line py-2.5 last:border-b-0">
            <dt className="text-ds-label text-fg-muted">{titleLabel(label)}</dt>
            <dd className="text-ds-label text-fg break-words">
                {value}{unit && <span className="text-fg-muted ml-1">{unit}</span>}
            </dd>
        </div>
    );
};

/* One group: its name on the left, the rows on the right, a rule between groups.
 * On a phone the name sits above the rows. */
const SpecSection = ({ title, children, colorClass = 'text-fg' }: { title: string, children: React.ReactNode, colorClass?: string }) => (
    <section className="grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] gap-x-8 gap-y-2 border-t border-line py-5 first:border-t-0 first:pt-0">
        <h3 className={`font-pixel text-ds-caption md:pt-3 ${colorClass}`}>{title}</h3>
        <dl>{children}</dl>
    </section>
);

// `os_family` + `os_version` are the structured truth; `os` is the display
// string. Where `os` adds nothing over the two ("Android 13"), prefer the
// structured pair — but keep `os` when it carries a distro or a dual boot
// ("Linux (RetroPie)", "Windows 11 / SteamOS", "OpenDingux").
// Clusters render one line each. "Cortex-A76 / Cortex-A55  2x / 6x" interleaved two
// facts and read as neither.
const formatClusters = (clusters: any): React.ReactNode | null => {
    if (!Array.isArray(clusters) || clusters.length === 0) return null;
    const lines = clusters
        .filter(c => c && (c.core || c.count))
        .map((c, i) => {
            const head = [c.count ? `${c.count} \u00d7` : null, c.core].filter(Boolean).join(' ');
            const clock = c.clock_mhz
                ? (c.clock_mhz >= 1000 ? `${(c.clock_mhz / 1000).toFixed(2).replace(/\.?0+$/, '')} GHz` : `${c.clock_mhz} MHz`)
                : null;
            return (
                <span key={i} className="block">
                    {head}
                    {clock && <em className="not-italic text-fg-muted"> @ {clock}</em>}
                </span>
            );
        });
    return lines.length > 0 ? <>{lines}</> : null;
};

const TITLE_CASE: Record<string, string> = {
    passive: 'Passive', active: 'Active', hybrid: 'Hybrid',
    mono: 'Mono', stereo: 'Stereo', surround: 'Surround',
    front: 'Front-facing', bottom: 'Bottom-firing', rear: 'Rear-facing',
    top: 'Top-firing', side: 'Side-firing', front_side: 'Front & side', internal: 'Internal',
    usb_c: 'USB-C', micro_usb: 'Micro USB', mini_usb: 'Mini USB',
    barrel_dc: 'DC barrel', proprietary: 'Proprietary', none: 'None',
    microsd: 'microSD', sd: 'SD', memory_stick: 'Memory Stick', cfexpress: 'CFexpress',
    m2_2230: 'M.2 2230 SSD', m2_2242: 'M.2 2242 SSD', external_ssd: 'External SSD',
    microsd_plus_m2: 'microSD + M.2 SSD',
    tempered_glass: 'Tempered glass', gorilla_glass: 'Gorilla Glass', plastic: 'Plastic',
    multiple: 'Multiple', back: 'Back',
};
const label = (v: any): string | null => (v ? (TITLE_CASE[String(v)] ?? String(v)) : null);

// "Active — 1 fan, heatpipe, vents" out of the structured columns, falling back to the
// original free text for rows the backfill could not read.
const formatCooling = (s: any): string | null => {
    if (!s.cooling_type) return s.cooling_solution || null;
    const parts: string[] = [];
    if (s.cooling_fan_count > 0) parts.push(`${s.cooling_fan_count} fan${s.cooling_fan_count > 1 ? 's' : ''}`);
    if (s.cooling_vapor_chamber) parts.push('vapor chamber');
    if (s.cooling_heatpipe) parts.push('heatpipe');
    if (s.cooling_heatsink) parts.push('heatsink');
    if (s.cooling_vents) parts.push('vents');
    return parts.length > 0 ? `${label(s.cooling_type)} \u2014 ${parts.join(', ')}` : label(s.cooling_type);
};

// "2 \u00d7 stereo, front-facing" — one standard phrasing for what was 48 spellings.
const formatSpeakers = (s: any): string | null => {
    if (!s.speaker_config && !s.speaker_count) return s.audio_speakers || null;
    const head = [s.speaker_count ? `${s.speaker_count} \u00d7` : null, label(s.speaker_config)?.toLowerCase()]
        .filter(Boolean).join(' ');
    const place = label(s.speaker_placement)?.toLowerCase();
    return [head || null, place].filter(Boolean).join(', ') || null;
};

const formatChargePort = (s: any): string | null => {
    if (!s.charge_port) return null;
    const head = s.charge_port_count > 1 ? `${s.charge_port_count} \u00d7 ${label(s.charge_port)}` : label(s.charge_port);
    const pos = s.charge_port_position ? `${label(s.charge_port_position)?.toLowerCase()}` : null;
    return [head, pos].filter(Boolean).join(', ');
};

const formatExpansion = (s: any): string | null => {
    if (!s.expansion_card_type) return s.microsd_type || null;
    // The combined value already names two slots of different kinds, so a count prefix
    // would read as "2 x microSD + M.2 SSD" — four slots, which is not what it means.
    const combined = String(s.expansion_card_type).includes('_plus_');
    const head = !combined && s.expansion_slot_count > 1
        ? `${s.expansion_slot_count} \u00d7 ${label(s.expansion_card_type)}`
        : label(s.expansion_card_type);
    return [head, s.expansion_speed_class].filter(Boolean).join(' \u00b7 ');
};

const formatLens = (s: any): string | null => {
    if (!s.lens_material) return s.screen_lens || null;
    return s.lens_laminated ? `${label(s.lens_material)} (OCA laminated)` : label(s.lens_material);
};

const formatSoc = (s: any): string | null => {
    const built = [s.soc_vendor, s.soc_name, s.soc_gen].filter(Boolean).join(' ');
    return built || s.soc || null;
};

const formatGpu = (s: any): string | null => {
    const built = [s.gpu_vendor, s.gpu_name].filter(Boolean).join(' ');
    return built || s.gpu_model || null;
};

const formatOs = (specs: any): string | null => {
    const family = specs.os_family ? String(specs.os_family) : '';
    const version = specs.os_version ? String(specs.os_version) : '';
    const free = specs.os ? String(specs.os).trim() : '';

    const structured = [family, version].filter(Boolean).join(' ');
    if (!free) return structured || null;
    if (!structured) return free;

    const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, '');
    return norm(free) === norm(structured)
        ? free.charAt(0).toUpperCase() + free.slice(1)
        : free;
};

const hasData = (keys: string[], specs: any): boolean => {
    if (!specs) return false;
    return keys.some(key => {
        if (key === 'variant_input_profile') return !!specs.variant_input_profile;
        const val = specs[key];
        return val !== null && val !== undefined && val !== '';
    });
};

export default function TechnicalReference({ mergedSpecs, viewMode = 'grid' }: TechnicalReferenceProps) {

    // --- FORMATTERS ---
    const getDimString = () => {
        if (mergedSpecs.width_mm && mergedSpecs.height_mm && mergedSpecs.depth_mm) {
            return `${mergedSpecs.width_mm} x ${mergedSpecs.height_mm} x ${mergedSpecs.depth_mm}`;
        }
        return null;
    };

    const formatRam = () => {
        if (!mergedSpecs.ram_mb) return null;
        if (mergedSpecs.ram_mb >= 1024) {
            return { val: parseFloat((mergedSpecs.ram_mb / 1024).toFixed(2)), unit: 'GB' };
        }
        return { val: mergedSpecs.ram_mb, unit: 'MB' };
    };
    const ramData = formatRam();

    const formatCpuClock = (min?: number, max?: number) => {
        if (!max && !min) return { value: null, unit: null };
        const refValue = max || min || 0;
        const useGhz = refValue >= 1000;
        const unit = useGhz ? 'GHz' : 'MHz';
        const divisor = useGhz ? 1000 : 1;
        const formatNum = (n: number) => parseFloat((n / divisor).toFixed(2));

        if (min && max && min !== max) {
            return { value: `${formatNum(min)} - ${formatNum(max)}`, unit };
        }
        return { value: formatNum(max || min || 0), unit };
    };
    const cpuClockData = formatCpuClock(mergedSpecs.cpu_clock_min_mhz, mergedSpecs.cpu_clock_max_mhz);
    // Same treatment as the CPU: a 1050 MHz part reads as 1.05 GHz everywhere else on
    // the page, and the hero already formatted it that way.
    const gpuClockData = formatCpuClock(mergedSpecs.gpu_clock_min_mhz ?? undefined, mergedSpecs.gpu_clock_mhz ?? undefined);

    const formatColors = (colors: string | string[] | undefined) => {
        if (!colors) return null;
        if (Array.isArray(colors)) return colors.join(', ');
        return colors;
    };

    const SECTIONS = {
        // Section order and membership mirror VARIANT_FORM_GROUPS one for one, so a field
        // you fill in under a heading in the admin appears under the same heading here.
        PLATFORM: ['os', 'os_family', 'os_version', 'os_secondary_family', 'ui_skin', 'model_no'],
        SILICON: ['soc', 'soc_vendor', 'soc_name', 'cpu_model', 'cpu_clusters', 'cpu_architecture', 'cpu_process_node', 'cpu_cores', 'cpu_threads', 'cpu_clock_max_mhz', 'gpu_model', 'gpu_vendor', 'gpu_name', 'gpu_architecture', 'gpu_cores', 'gpu_compute_units', 'gpu_clock_min_mhz', 'gpu_clock_mhz', 'gpu_teraflops', 'benchmark_score', 'performance_grade'],
        MEMORY: ['ram_mb', 'ram_type', 'ram_speed_mhz', 'storage_gb', 'storage_type', 'storage_expandable'],
        DISPLAY: ['screen_size_inch', 'screen_resolution_x', 'display_type', 'display_tech', 'refresh_rate_hz', 'brightness_nits', 'touchscreen', 'aspect_ratio', 'ppi', 'second_screen_size', 'second_screen_touch', 'second_screen_ppi', 'second_screen_aspect_ratio', 'second_screen_refresh_rate', 'second_screen_nits'],
        INPUT: ['variant_input_profile'],
        CONNECTIVITY: ['wifi_specs', 'bluetooth_specs', 'other_connectivity', 'cellular_connectivity', 'video_out'],
        POWER: ['battery_swappable', 'battery_capacity_mah', 'battery_capacity_wh', 'battery_type', 'charging_speed_w', 'tdp_wattage', 'charging_tech', 'charge_port', 'cooling_solution', 'cooling_type'],
        CHASSIS: ['width_mm', 'height_mm', 'depth_mm', 'weight_g', 'body_material', 'available_colors', 'ports'],
        AUDIO: ['audio_speakers', 'speaker_config', 'has_headphone_jack', 'has_microphone', 'biometrics', 'camera_specs', 'sensors']
    };

    const content = (
        <TechViewContext.Provider value={viewMode}>
            {/* PLATFORM / OS */}
            {hasData(SECTIONS.PLATFORM, mergedSpecs) && (
                <SpecSection title="Platform" colorClass="text-violet-400">
                    <SpecRow label="OS" value={formatOs(mergedSpecs)} />
                    <SpecRow label="Second OS" value={[(mergedSpecs as any).os_secondary_family, (mergedSpecs as any).os_secondary_version].filter(Boolean).join(' ').replace(/^./, (c) => c.toUpperCase()) || null} />
                    <SpecRow label="UI Skin" value={mergedSpecs.ui_skin} />
                    {/* Some rows hold the configuration code (8G_DPAD_TOP) here, not a model number. */}
                    <SpecRow label="Model No" value={mergedSpecs.model_no && mergedSpecs.model_no !== (mergedSpecs as any).variant_name ? mergedSpecs.model_no : null} />
                </SpecSection>
            )}

            {/* SILICON */}
            {hasData(SECTIONS.SILICON, mergedSpecs) && (
                <SpecSection title="Silicon" colorClass="text-violet-400">
                    <SpecRow label="Chip" value={formatSoc(mergedSpecs)} />
                    <SpecRow label="CPU" value={formatClusters(mergedSpecs.cpu_clusters) ?? mergedSpecs.cpu_model} />
                    {/* One row, not two: cpu_arch is the clean enum, cpu_architecture the imported text. */}
                    <SpecRow label="Architecture" value={formatArch(mergedSpecs.cpu_arch) ?? mergedSpecs.cpu_architecture} />
                    <SpecRow label="Process Node" value={withUnit(mergedSpecs.cpu_process_node, 'nm')} />
                    <SpecRow label="CPU Cores" value={mergedSpecs.cpu_cores} />
                    <SpecRow label="CPU Threads" value={mergedSpecs.cpu_threads && mergedSpecs.cpu_threads !== mergedSpecs.cpu_cores ? mergedSpecs.cpu_threads : null} />
                    <SpecRow label="CPU Clock" value={cpuClockData.value} unit={cpuClockData.unit} />
                    <SpecRow label="GPU" value={formatGpu(mergedSpecs)} />
                    <SpecRow label="GPU Driver" value={mergedSpecs.gpu_driver} />
                    <SpecRow label="Vulkan" value={mergedSpecs.vulkan_support} />
                    <SpecRow label="GPU Arch" value={mergedSpecs.gpu_architecture} />
                    <SpecRow label="GPU Cores" value={mergedSpecs.gpu_cores} />
                    <SpecRow label="Compute Units" value={mergedSpecs.gpu_compute_units} />
                    <SpecRow label="GPU Clock" value={gpuClockData.value} unit={gpuClockData.unit} />
                    <SpecRow label="GPU Performance" value={mergedSpecs.gpu_teraflops} unit="TFLOPS" />
                    <SpecRow label="Benchmark" value={mergedSpecs.benchmark_score} />
                    <SpecRow label="Performance Rating" value={mergedSpecs.performance_grade} />
                </SpecSection>
            )}

            {/* MEMORY & STORAGE */}
            {hasData(SECTIONS.MEMORY, mergedSpecs) && (
                <SpecSection title="Memory & storage" colorClass="text-blue-400">
                    <SpecRow label="RAM" value={ramData?.val} unit={ramData?.unit} />
                    <SpecRow label="RAM Type" value={mergedSpecs.ram_type} />
                    <SpecRow label="RAM Speed" value={mergedSpecs.ram_speed_mhz} unit="MHz" />
                    <SpecRow label="Storage" value={mergedSpecs.storage_gb} unit="GB" />
                    <SpecRow label="Storage Type" value={mergedSpecs.storage_type} />
                    <SpecRow label="Expandable" value={yesNo(mergedSpecs.storage_expandable as any)} />
                    <SpecRow label="Card Slot" value={formatExpansion(mergedSpecs)} />
                </SpecSection>
            )}

            {/* DISPLAY */}
            {hasData(SECTIONS.DISPLAY, mergedSpecs) && (
                <SpecSection title="Display" colorClass="text-cyan-400">
                    <SpecRow label="Size" value={mergedSpecs.screen_size_inch} unit='"' />
                    <SpecRow label="Resolution" value={mergedSpecs.screen_resolution_x && mergedSpecs.screen_resolution_y ? `${mergedSpecs.screen_resolution_x} × ${mergedSpecs.screen_resolution_y}` : null} />
                    <SpecRow label="Panel Type" value={mergedSpecs.display_type} />
                    <SpecRow label="Technology" value={mergedSpecs.display_tech} />
                    <SpecRow label="Refresh Rate" value={mergedSpecs.refresh_rate_hz} unit="Hz" />
                    <SpecRow label="Brightness" value={mergedSpecs.brightness_nits} unit="nits" />
                    <SpecRow label="Touchscreen" value={yesNo(mergedSpecs.touchscreen as any)} />
                    <SpecRow label="Aspect Ratio" value={mergedSpecs.aspect_ratio} />
                    <SpecRow label="PPI" value={mergedSpecs.ppi} />
                    <SpecRow label="Screen Lens" value={formatLens(mergedSpecs)} />
                    {mergedSpecs.second_screen_size && (
                        <>
                             <div className="px-4 py-2 border-b border-line bg-surface-raised font-mono text-ds-caption text-fg-muted">Second screen</div>
                             <SpecRow label="Size 2" value={mergedSpecs.second_screen_size} unit='"' />
                             <SpecRow label="Resolution 2" value={mergedSpecs.second_screen_resolution_x && mergedSpecs.second_screen_resolution_y ? `${mergedSpecs.second_screen_resolution_x} × ${mergedSpecs.second_screen_resolution_y}` : null} />
                             <SpecRow label="Panel 2" value={mergedSpecs.second_screen_display_type} />
                             <SpecRow label="Technology 2" value={mergedSpecs.second_screen_tech} />
                             <SpecRow label="Lens 2" value={mergedSpecs.second_screen_lens} />
                             <SpecRow label="Touch 2" value={yesNo(mergedSpecs.second_screen_touch as any)} />
                             <SpecRow label="Aspect Ratio 2" value={mergedSpecs.second_screen_aspect_ratio} />
                             <SpecRow label="PPI 2" value={mergedSpecs.second_screen_ppi} />
                             <SpecRow label="Refresh 2" value={mergedSpecs.second_screen_refresh_rate} unit="Hz" />
                             <SpecRow label="Brightness 2" value={mergedSpecs.second_screen_nits} unit="nits" />
                        </>
                    )}
                </SpecSection>
            )}

            {/* INPUT */}
            {hasData(SECTIONS.INPUT, mergedSpecs) && (
                <SpecSection title="Input" colorClass="text-violet-400">
                    {mergedSpecs.variant_input_profile ? (
                        <>
                            <SpecRow label="D-pad shape" value={formatInputEnum('rc_dpad_shape', mergedSpecs.variant_input_profile.dpad_shape)} />
                            <SpecRow label="D-pad tech" value={formatInputEnum('rc_button_tech', mergedSpecs.variant_input_profile.dpad_tech)} />
                            <SpecRow label="D-pad position" value={formatInputEnum('rc_placement', mergedSpecs.variant_input_profile.dpad_placement)} />
                            <SpecRow label="Face Buttons" value={mergedSpecs.variant_input_profile.face_button_count} />
                            <SpecRow label="Face Tech" value={formatInputEnum('rc_button_tech', mergedSpecs.variant_input_profile.face_button_tech)} />
                            <SpecRow label="Face Labels" value={formatInputEnum('rc_label_scheme', mergedSpecs.variant_input_profile.face_label_scheme)} />
                            <SpecRow label="Sticks" value={mergedSpecs.variant_input_profile.stick_count} />
                            <SpecRow label="Stick Layout" value={formatInputEnum('rc_stick_layout', mergedSpecs.variant_input_profile.stick_layout)} />
                            <SpecRow label="Stick position" value={formatInputEnum('rc_placement', mergedSpecs.variant_input_profile.stick_placement)} />
                            <SpecRow label="Stick Tech" value={formatInputEnum('rc_button_tech', mergedSpecs.variant_input_profile.stick_tech)} />
                            <SpecRow label="Stick Clicks" value={yesNo(mergedSpecs.variant_input_profile.stick_clicks)} />
                            <SpecRow label="Stick Cap" value={formatInputEnum('rc_stick_cap', mergedSpecs.variant_input_profile.stick_cap)} />
                            <SpecRow label="Triggers" value={formatInputEnum('rc_trigger_type', mergedSpecs.variant_input_profile.trigger_type)} />
                            <SpecRow label="Trigger Tech" value={formatInputEnum('rc_button_tech', mergedSpecs.variant_input_profile.trigger_tech)} />
                            <SpecRow label="Trigger Layout" value={formatInputEnum('rc_trigger_layout', mergedSpecs.variant_input_profile.trigger_layout)} />
                            <SpecRow label="Bumpers" value={formatInputEnum('rc_trigger_type', mergedSpecs.variant_input_profile.bumper_type)} />
                            <SpecRow label="Bumper Tech" value={formatInputEnum('rc_button_tech', mergedSpecs.variant_input_profile.bumper_tech)} />
                            <SpecRow label="Back Buttons" value={mergedSpecs.variant_input_profile.back_button_count} />
                            <SpecRow label="System Buttons" value={formatInputEnum('rc_system_button_set', mergedSpecs.variant_input_profile.system_button_set)} />
                            <SpecRow label="System Labels" value={mergedSpecs.variant_input_profile.system_buttons_text} />
                            <SpecRow label="Gyro" value={yesNo(mergedSpecs.variant_input_profile.has_gyro)} />
                            <SpecRow label="Rumble" value={yesNo(mergedSpecs.variant_input_profile.has_rumble)} />
                            <SpecRow label="Touchpads" value={mergedSpecs.variant_input_profile.touchpad_count} />
                            <SpecRow label="Pad Clicks" value={yesNo(mergedSpecs.variant_input_profile.touchpad_clickable)} />
                            <SpecRow label="Keyboard" value={yesNo(mergedSpecs.variant_input_profile.has_keyboard)} />
                            {mergedSpecs.variant_input_profile.input_notes && <SpecRow label="Input Notes" value={mergedSpecs.variant_input_profile.input_notes} />}
                        </>
                    ) : (
                        <div className="px-4 py-2.5 font-mono text-ds-label text-fg-muted">No input data yet</div>
                    )}
                </SpecSection>
            )}

            {/* CONNECTIVITY */}
            {hasData(SECTIONS.CONNECTIVITY, mergedSpecs) && (
                <SpecSection title="Connectivity" colorClass="text-yellow-400">
                    <SpecRow label="Wi-Fi" value={mergedSpecs.wifi_specs} />
                    <SpecRow label="Bluetooth" value={mergedSpecs.bluetooth_specs} />
                    <SpecRow label="Cellular" value={yesNo(mergedSpecs.cellular_connectivity as any)} />
                    <SpecRow label="Video Out" value={mergedSpecs.video_out} />
                    <SpecRow label="Other" value={mergedSpecs.other_connectivity} />
                </SpecSection>
            )}

            {/* POWER & CHASSIS */}
            {hasData(SECTIONS.POWER, mergedSpecs) && (
                <SpecSection title="Power & thermals" colorClass="text-emerald-400">
                    <SpecRow label="Battery capacity" value={mergedSpecs.battery_capacity_mah} unit="mAh" />
                    <SpecRow label="Battery Energy" value={mergedSpecs.battery_capacity_wh} unit="Wh" />
                    <SpecRow label="Type" value={mergedSpecs.battery_type} />
                    <SpecRow label="Swappable" value={yesNo((mergedSpecs as any).battery_swappable)} />
                    <SpecRow label="Charge Port" value={formatChargePort(mergedSpecs)} />
                    <SpecRow label="Charging" value={mergedSpecs.charging_speed_w} unit="W" />
                    <SpecRow label="Charging Tech" value={mergedSpecs.charging_tech} />
                    <SpecRow label="TDP" value={mergedSpecs.tdp_wattage} unit="W" />
                    <SpecRow label="Cooling" value={formatCooling(mergedSpecs)} />
                </SpecSection>
            )}

            {/* CHASSIS */}
            {hasData(SECTIONS.CHASSIS, mergedSpecs) && (
                <SpecSection title="Chassis" colorClass="text-emerald-400">
                    <SpecRow label="Dimensions" value={getDimString()} unit="mm" />
                    <SpecRow label="Weight" value={mergedSpecs.weight_g} unit="g" />
                    <SpecRow label="Material" value={mergedSpecs.body_material} />
                    <SpecRow label="Colors" value={formatColors(mergedSpecs.available_colors)} />
                    <SpecRow label="Ports" value={mergedSpecs.ports} />
                </SpecSection>
            )}

            {/* AUDIO & EXTRAS */}
            {hasData(SECTIONS.AUDIO, mergedSpecs) && (
                <SpecSection title="Audio & sensors" colorClass="text-pink-400">
                    <SpecRow label="Speakers" value={formatSpeakers(mergedSpecs)} />
                    <SpecRow label="Audio Output" value={mergedSpecs.audio_tech} />
                    <SpecRow label="Sensors" value={mergedSpecs.sensors} />
                    <SpecRow label="Headphone Jack" value={mergedSpecs.has_headphone_jack && (mergedSpecs as any).headphone_jack_position ? `Yes (${label((mergedSpecs as any).headphone_jack_position)?.toLowerCase()})` : yesNo(mergedSpecs.has_headphone_jack)} />
                    <SpecRow label="Microphone" value={yesNo(mergedSpecs.has_microphone)} />
                    <SpecRow label="Biometrics" value={mergedSpecs.biometrics} />
                    <SpecRow label="Camera" value={mergedSpecs.camera_specs} />
                </SpecSection>
            )}

        </TechViewContext.Provider>
    );

    return (
        <div>
            {content}
        </div>
    );
}
