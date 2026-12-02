'use client';

import { useState } from 'react';
import { buttonClass } from '../../ds/Button';
import {
    TextInput, TextArea, NumberInput, Select, Segmented, TriState, Switch, Checkbox, Chips, Tags, DateField, Clusters,
    type Cluster, type DatePrecision,
} from './fields';
import { Section, Group, Spacer, SaveStatus, type SaveState } from './layout';
import { useAdminFocus } from '../shell/AdminShell';

/**
 * The parts kit, laid out as a pretend console so each part is seen where it will be
 * used. Nothing here touches the database: changes are listed in the log on the right.
 */

const GB: { label: string; factor: number }[] = [{ label: 'GB', factor: 1024 }, { label: 'MB', factor: 1 }];
const STORAGE = [{ label: 'TB', factor: 1024 * 1024 }, { label: 'GB', factor: 1024 }, { label: 'MB', factor: 1 }];
const CLOCK = [{ label: 'GHz', factor: 1000 }, { label: 'MHz', factor: 1 }];

export default function KitPreview() {
    const [d, setD] = useState<Record<string, any>>({
        variant_name: '8 GB / 128 GB', slug: '8gb-128gb', release_date: '2025-04-01', release_date_precision: 'month',
        price_launch_usd: 199, os_family: 'android', os_version: '13', soc_vendor: 'Qualcomm', soc_name: 'Snapdragon 865',
        cpu_clusters: [
            { count: 1, core: 'Cortex-A77', clock_mhz: 2840, uarch_year: 2019 },
            { count: 3, core: 'Cortex-A77', clock_mhz: 2420, uarch_year: 2019 },
            { count: 4, core: 'Cortex-A55', clock_mhz: 1800, uarch_year: 2017 },
        ],
        cpu_clock_max_mhz: 2840, ram_mb: 8192, storage_mb: 131072,
        screen_size_inch: 4.7, screen_resolution_x: 1280, screen_resolution_y: 960, display_type: 'IPS',
        refresh_rate: 60, has_touchscreen: true, lens_laminated: null, has_second_screen: false,
        colors: ['Black', 'Indigo'], connectivity: ['Wi-Fi', 'Bluetooth'], is_featured: false, notes: '',
    });
    const [log, setLog] = useState<string[]>([]);
    const [state, setState] = useState<SaveState>('idle');
    const [open, setOpen] = useState<Record<string, boolean>>({ basics: true, silicon: true, display: true, parts: false });
    const { focus, setFocus } = useAdminFocus();

    const set = (k: string, label: string) => (v: any) => {
        setD(p => ({ ...p, [k]: v }));
        setState('saving');
        setLog(l => [`${label} → ${Array.isArray(v) ? (v.length ? JSON.stringify(v) : 'empty') : v === null ? 'empty' : String(v)}`, ...l].slice(0, 12));
        setTimeout(() => setState('saved'), 350);
    };
    const toggle = (k: string) => setOpen(o => ({ ...o, [k]: !o[k] }));
    const count = (keys: string[]) => ({
        filled: keys.filter(k => !(d[k] === null || d[k] === undefined || d[k] === '' || (Array.isArray(d[k]) && !d[k].length))).length,
        total: keys.length,
    });

    return (
        <div className="px-4 md:px-8 py-8">
            <header className={`flex flex-wrap items-end justify-between gap-4 mb-6 ${focus ? "" : "xl:max-w-[1404px]"}`}>
                <div>
                    <h1 className="font-pixel text-[20px] md:text-[24px] leading-tight">
                        Parts <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">kit</span>
                        <span className="ds-cursor text-page">_</span>
                    </h1>
                    <p className="mt-2 text-ds-body text-fg-secondary">Every field the editors are built from, on a pretend console. Nothing here is saved.</p>
                </div>
                <button type="button" className={buttonClass('outline')} onClick={() => setFocus(!focus)}>
                    {focus ? 'Exit focus' : 'Try focus mode'}
                </button>
            </header>

            <div className={`grid gap-6 ${focus ? '' : 'xl:grid-cols-[minmax(0,1100px)_280px]'}`}>
                <div className="min-w-0">
                    <Section id="kit-basics" title="Variant basics" {...count(['variant_name', 'slug', 'release_date', 'price_launch_usd'])}
                        open={open.basics} onToggle={() => toggle('basics')} narrow={focus}>
                        <TextInput label="Variant name" value={d.variant_name} onCommit={set('variant_name', 'Variant name')} placeholder="e.g. 8 GB / 128 GB" />
                        <TextInput label="URL slug" value={d.slug} onCommit={set('slug', 'URL slug')} mono hint="Used in comparison links." />
                        <DateField label="Release date" date={d.release_date} precision={d.release_date_precision as DatePrecision}
                            onCommit={(v) => { set('release_date', 'Release date')(v.date); setD(p => ({ ...p, release_date_precision: v.precision })); }} />
                        <NumberInput label="Launch price" value={d.price_launch_usd} onCommit={set('price_launch_usd', 'Launch price')} suffix="USD" />
                        <Switch label="Featured on the home page" checked={!!d.is_featured} onCommit={set('is_featured', 'Featured')} />
                    </Section>

                    <Section id="kit-silicon" title="Platform and silicon" hint="What it runs and what it runs on"
                        {...count(['os_family', 'os_version', 'soc_vendor', 'soc_name', 'cpu_clusters', 'ram_mb', 'storage_mb'])}
                        open={open.silicon} onToggle={() => toggle('silicon')} narrow={focus}>
                        <Group title="Platform" />
                        <Select label="Operating system" value={d.os_family} onCommit={set('os_family', 'Operating system')}
                            options={[{ value: 'android', label: 'Android' }, { value: 'linux', label: 'Linux' }, { value: 'windows', label: 'Windows' }, { value: 'steamos', label: 'SteamOS' }, { value: 'proprietary', label: 'Own system' }]} />
                        <TextInput label="Version" value={d.os_version} onCommit={set('os_version', 'OS version')} placeholder="e.g. 13" />
                        <Group title="Chip" />
                        <Select label="Chip maker" value={d.soc_vendor} onCommit={set('soc_vendor', 'Chip maker')}
                            options={['Qualcomm', 'MediaTek', 'Rockchip', 'Allwinner', 'Unisoc', 'AMD', 'Intel', 'Apple']} />
                        <TextInput label="Chip name" value={d.soc_name} onCommit={set('soc_name', 'Chip name')} placeholder="e.g. Snapdragon 865" />
                        <Clusters label="CPU cores" value={d.cpu_clusters as Cluster[]} onCommit={set('cpu_clusters', 'CPU cores')}
                            hint="Fastest first. A newer core design beats a higher clock." />
                        <NumberInput label="Top CPU clock" value={d.cpu_clock_max_mhz} onCommit={set('cpu_clock_max_mhz', 'Top CPU clock')} units={CLOCK} />
                        <Spacer />
                        <Group title="Memory and storage" />
                        <NumberInput label="RAM" value={d.ram_mb} onCommit={set('ram_mb', 'RAM')} units={GB} integer />
                        <NumberInput label="Storage" value={d.storage_mb} onCommit={set('storage_mb', 'Storage')} units={STORAGE} integer />
                    </Section>

                    <Section id="kit-display" title="Display"
                        {...count(['screen_size_inch', 'screen_resolution_x', 'screen_resolution_y', 'display_type', 'refresh_rate', 'has_touchscreen', 'lens_laminated'])}
                        open={open.display} onToggle={() => toggle('display')} narrow={focus}>
                        <NumberInput label="Screen size" value={d.screen_size_inch} onCommit={set('screen_size_inch', 'Screen size')} suffix="inch" />
                        <Segmented label="Panel" value={d.display_type} onCommit={set('display_type', 'Panel')}
                            options={[{ value: 'IPS', label: 'IPS' }, { value: 'OLED', label: 'OLED' }, { value: 'AMOLED', label: 'AMOLED' }, { value: 'TFT', label: 'TFT' }]} />
                        <NumberInput label="Width" value={d.screen_resolution_x} onCommit={set('screen_resolution_x', 'Width')} suffix="px" integer />
                        <NumberInput label="Height" value={d.screen_resolution_y} onCommit={set('screen_resolution_y', 'Height')} suffix="px" integer
                            hint={d.screen_resolution_x && d.screen_resolution_y && d.screen_size_inch
                                ? `${Math.round(Math.hypot(d.screen_resolution_x, d.screen_resolution_y) / d.screen_size_inch)} PPI, worked out for you` : undefined} />
                        <NumberInput label="Refresh rate" value={d.refresh_rate} onCommit={set('refresh_rate', 'Refresh rate')} suffix="Hz" integer />
                        <TriState label="Touchscreen" value={d.has_touchscreen} onCommit={set('has_touchscreen', 'Touchscreen')} />
                        <TriState label="Laminated" value={d.lens_laminated} onCommit={set('lens_laminated', 'Laminated')} hint="No air gap between glass and panel." />
                        <Spacer />
                        <div className="col-span-full">
                            <Switch label="Has a second screen" checked={!!d.has_second_screen} onCommit={set('has_second_screen', 'Second screen')}
                                hint="Off unless the device really has one. Turning it on shows the second screen's fields." />
                        </div>
                        {d.has_second_screen && (
                            <>
                                <NumberInput label="Second screen size" value={d.second_screen_size} onCommit={set('second_screen_size', 'Second screen size')} suffix="inch" />
                                <TriState label="Second screen touch" value={d.second_screen_touch} onCommit={set('second_screen_touch', 'Second screen touch')} />
                            </>
                        )}
                    </Section>

                    <Section id="kit-parts" title="Other parts" hint="Chips, tags, long text, checkbox"
                        open={open.parts} onToggle={() => toggle('parts')} narrow={focus}>
                        <Chips label="Connectivity" value={d.connectivity} onCommit={set('connectivity', 'Connectivity')}
                            options={['Wi-Fi', 'Bluetooth', '4G', '5G', 'NFC', 'HDMI out', 'USB video out']} />
                        <Tags label="Colours" value={d.colors} onCommit={set('colors', 'Colours')} hint="Type a colour and press Enter." />
                        <TextArea label="Notes" value={d.notes} onCommit={set('notes', 'Notes')} placeholder="Anything worth remembering about this variant" />
                        <Checkbox label="Checked against the maker's spec sheet" checked={!!d.checked} onCommit={set('checked', 'Checked')} />
                    </Section>
                </div>

                {!focus && (
                    <aside className="hidden xl:block">
                        <div className="sticky top-6 border border-line bg-surface-card">
                            <p className="px-4 h-11 flex items-center border-b border-line text-ds-label font-semibold">What would be saved</p>
                            {log.length === 0
                                ? <p className="px-4 py-4 text-ds-caption text-fg-muted">Change a field and leave it. Typed fields save when you click away or press Enter, clicked ones at once.</p>
                                : <ul className="px-4 py-3 space-y-1.5">{log.map((l, i) => <li key={i} className="font-mono text-ds-caption text-fg-secondary break-words">{l}</li>)}</ul>}
                        </div>
                    </aside>
                )}
            </div>

            <div className="sticky bottom-0 -mx-4 md:-mx-8 mt-6 px-4 md:px-8 h-14 flex items-center gap-3 bg-surface-page border-t border-line">
                <SaveStatus state={state} />
                <span className="ml-auto flex gap-2">
                    <button type="button" className={buttonClass('outline')}>Preview ↗</button>
                    <button type="button" className={buttonClass('main')}>Mark as checked, next →</button>
                </span>
            </div>
        </div>
    );
}
