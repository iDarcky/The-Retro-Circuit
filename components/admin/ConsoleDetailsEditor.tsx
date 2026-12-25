'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ConsoleDetails, Manufacturer } from '../../lib/types';
import { updateConsole, deleteConsole } from '../../app/actions/consoles';
import { buildSummary } from '../../lib/scoring/verdict';
import { buildProsCons } from '../../lib/scoring/pros-cons';
import { fetchSpecPools } from '../../app/actions/scoring';
import ConsoleGalleryManager from './ConsoleGalleryManager';
import ConsoleCommerceSection from './ConsoleCommerceSection';
import type { LinkReviewRow } from '../../app/actions/commerce';
import { TextInput, TextArea, Select, Segmented, Switch, Field, noAutofill } from './kit/fields';
import { ImageField } from './kit/ImageField';
import { Section, Group, type SaveState } from './kit/layout';
import { useSaveQueue } from '@/lib/hooks/useSaveQueue';

/**
 * What every variant of a console shares: name, brand, photos, words, buy links.
 *
 * Each field saves on its own when it is committed (leaving a typed box, or clicking a
 * choice), and only that field is sent. Saves run one after another so two quick changes
 * cannot overtake each other.
 */

const CATEGORIES = [
    { value: 'emulation', label: 'Emulation handheld' },
    { value: 'pc_gaming', label: 'PC gaming handheld' },
    { value: 'fpga', label: 'FPGA handheld' },
    { value: 'legacy', label: 'Original hardware' },
];
const STATUSES = [
    { value: 'draft', label: 'Draft' },
    { value: 'review', label: 'Review' },
    { value: 'published', label: 'Published' },
    { value: 'archived', label: 'Archived' },
] as const;
const RELEASE = [
    { value: 'released', label: 'Released' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'rumoured', label: 'Rumoured' },
    { value: 'discontinued', label: 'Discontinued' },
];
export const FORM_FACTORS = ['Horizontal', 'Vertical', 'Clamshell', 'Other'];
const SCORES = ['1', '2', '3', '4', '5'].map(v => ({ value: v, label: v }));

const EDITABLE = [
    'name', 'manufacturer_id', 'form_factor', 'device_category', 'status', 'release_status', 'is_featured',
    'image_url', 'description', 'pros', 'cons', 'setup_ease_score', 'community_score',
    'has_cartridge_slot', 'supported_cartridge_types', 'chassis_features', 'archived_official_url', 'official_url',
    'not_on_amazon', 'not_on_aliexpress',
] as const;
type Key = typeof EDITABLE[number];

const pick = (c: any) => Object.fromEntries(EDITABLE.map(k => [k, c?.[k] ?? null])) as Record<Key, any>;
const filled = (v: unknown) => !(v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0));
const toLines = (s: string | null): string[] | null => {
    const out = (s ?? '').split('\n').map(l => l.trim()).filter(Boolean);
    return out.length ? out : null;
};

export const CONSOLE_SECTIONS = [
    { id: 'cs-basics', title: 'Basics' },
    { id: 'cs-photos', title: 'Photos' },
    { id: 'cs-words', title: 'Description and verdict' },
    { id: 'cs-finder', title: 'Score inputs' },
    { id: 'cs-extras', title: 'Cartridges and extras' },
    { id: 'cs-links', title: 'Buy and review links' },
];

export default function ConsoleDetailsEditor({
    initialConsole, manufacturers, initialLinks, onStatus, onLinksChanged, narrow = false,
}: {
    initialConsole: ConsoleDetails;
    manufacturers: Manufacturer[];
    initialLinks: LinkReviewRow[];
    onStatus: (state: SaveState, message?: string) => void;
    /** A shop link or Amazon ID was saved: those don't go through onStatus. */
    onLinksChanged?: () => void;
    narrow?: boolean;
}) {
    const router = useRouter();
    const [data, setData] = useState<Record<Key, any>>(() => pick(initialConsole));
    const [errors, setErrors] = useState<Partial<Record<Key | 'slug', string>>>({});
    const [open, setOpen] = useState<Record<string, boolean>>({});
    const [summaryNote, setSummaryNote] = useState<string | null>(null);
    const [prosNote, setProsNote] = useState<string | null>(null);
    const [slugDraft, setSlugDraft] = useState(initialConsole.slug);
    const [slugBusy, setSlugBusy] = useState(false);
    const enqueue = useSaveQueue();

    /** Commit one field: show it at once, then save it after any save still running. */
    const set = (k: Key) => (v: any) => {
        if (k === 'name' && !String(v ?? '').trim()) { setErrors(e => ({ ...e, name: 'A console needs a name.' })); return; }
        if (k === 'manufacturer_id' && !v) { setErrors(e => ({ ...e, manufacturer_id: 'Pick a brand.' })); return; }
        if (k === 'status' && v === 'published' && !data.image_url) { setErrors(e => ({ ...e, status: 'Add a main photo before publishing.' })); return; }
        if ((k === 'archived_official_url' || k === 'official_url') && v && !/^https:\/\/\S+$/.test(String(v))) { setErrors(e => ({ ...e, [k]: 'Paste a full link that starts with https://' })); return; }
        if (k === 'image_url' && !v && data.status === 'published') { setErrors(e => ({ ...e, image_url: 'A published console needs a main photo.' })); return; }
        setErrors(e => ({ ...e, [k]: undefined }));
        setData(p => ({ ...p, [k]: v }));
        onStatus('saving');
        enqueue(async () => {
            const res = await updateConsole(initialConsole.id, { [k]: v } as any);
            if (!res.success) { onStatus('error', `Not saved: ${res.message}`); return; }
            onStatus('saved', k === 'status' && v === 'published' ? 'Published' : undefined);
            if (k === 'status' || k === 'name' || k === 'manufacturer_id') router.refresh();
        });
    };

    const saveSlug = async () => {
        const s = slugDraft.trim();
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) { setErrors(p => ({ ...p, slug: 'Use a-z, 0-9 and single dashes.' })); return; }
        if (initialConsole.status === 'published' &&
            !window.confirm(`This console is live. Changing its address breaks links to /consoles/${initialConsole.slug} unless a redirect is added. Change it anyway?`)) return;
        setSlugBusy(true);
        const res = await updateConsole(initialConsole.id, { slug: s } as any);
        setSlugBusy(false);
        if (!res.success) { setErrors(p => ({ ...p, slug: res.message })); return; }
        router.replace(`/admin/consoles/${s}`);
    };

    const draftSummary = () => {
        const variants: any[] = (initialConsole as any).variants || [];
        const def = variants.find((v: any) => v.is_default) || variants[0];
        if (!def) { setSummaryNote('No variant yet, so there are no specs to summarise.'); return; }
        const prices = variants.map((v: any) => v.price_launch_usd || 0).filter((p: number) => p > 0);
        const profile = def.emulation_profile || (Array.isArray(def.emulation_profiles) ? def.emulation_profiles[0] : def.emulation_profiles);
        const text = buildSummary({
            name: data.name || '',
            brand: (initialConsole as any).manufacturer?.name,
            deviceCategory: data.device_category || def.device_category,
            formFactor: data.form_factor,
            releaseYear: def.release_date ? String(def.release_date).slice(0, 4) : null,
            socName: def.soc_name, socVendor: def.soc_vendor,
            cpuClusters: def.cpu_clusters,
            ramMb: def.ram_mb,
            screenInch: def.screen_size_inch,
            screenResX: def.screen_resolution_x, screenResY: def.screen_resolution_y,
            batteryMah: def.battery_capacity_mah, batteryWh: def.battery_capacity_wh,
            osFamily: def.os_family,
            priceLow: prices.length ? Math.min(...prices) : null,
            priceHigh: prices.length ? Math.max(...prices) : null,
            variantCount: variants.length,
            profile,
        });
        if (!text) { setSummaryNote('Not enough specs filled in for a useful draft yet.'); return; }
        set('description')(text);
        setSummaryNote('Drafted from the specs. Rewrite anything opinionated by hand.');
    };

    /** Fill Pros and Cons from the default configuration's specs, for checking by hand.
     *  Saved like a typed edit; the console page shows only what is saved here. */
    const draftProsCons = async () => {
        const variants: any[] = (initialConsole as any).variants || [];
        const def = variants.find((v: any) => v.is_default) || variants[0];
        if (!def) { setProsNote('No variant yet, so there are no specs to draft from.'); return; }
        setProsNote('Drafting…');
        const pools = await fetchSpecPools();
        const one = (x: any) => (Array.isArray(x) ? x[0] : x) ?? null;
        const { pros, cons } = buildProsCons({
            variant: def,
            profile: def.emulation_profile || one(def.emulation_profiles),
            input: one(def.variant_input_profile),
            pools,
            deviceCategory: data.device_category,
        });
        if (!pros.length && !cons.length) { setProsNote('Not enough specs filled in for a useful draft yet.'); return; }
        set('pros')(pros.length ? pros : null);
        set('cons')(cons.length ? cons : null);
        setProsNote('Drafted from the specs of the main configuration. Check each line and edit anything that reads wrong.');
    };

    const handleDelete = async () => {
        if (!window.confirm(`Delete "${initialConsole.name}" and all its variants? This cannot be undone.`)) return;
        const res = await deleteConsole(initialConsole.id);
        if (res.success) router.push('/admin/consoles');
        else onStatus('error', res.message || 'Could not delete');
    };

    const count = (keys: Key[]) => ({ filled: keys.filter(k => filled(data[k])).length, total: keys.length });
    const sec = (id: string) => ({ id, open: !!open[id], onToggle: () => setOpen(p => ({ ...p, [id]: !p[id] })), narrow });
    const words = String(data.description || '').trim();
    const brandOptions = manufacturers.map(m => ({ value: m.id, label: m.name })).sort((a, b) => a.label.localeCompare(b.label));

    return (
        <div>
            <Section title="Basics" {...sec('cs-basics')} {...count(['name', 'manufacturer_id', 'form_factor', 'device_category', 'release_status'])}>
                <TextInput label="Console name" value={data.name} onCommit={set('name')} error={errors.name} />
                <Field label="Page address" error={errors.slug} hint={errors.slug ? undefined : 'Not saved on its own: changing it moves the page.'}>
                    <div className="flex gap-2">
                        <div className={`flex flex-1 min-w-0 h-10 bg-surface-raised border ${errors.slug ? 'border-status-error' : 'border-line focus-within:border-fg-secondary'}`}>
                            <span className="flex items-center pl-3 font-mono text-ds-label text-fg-muted">/consoles/</span>
                            <input type="search" {...noAutofill} aria-label="Page address" value={slugDraft}
                                onChange={(e) => { setSlugDraft(e.target.value.toLowerCase()); setErrors(p => ({ ...p, slug: undefined })); }}
                                className="flex-1 min-w-0 bg-transparent pr-3 font-mono text-ds-body text-fg focus:outline-none" />
                        </div>
                        {slugDraft !== initialConsole.slug && (
                            <button type="button" onClick={saveSlug} disabled={slugBusy}
                                className="h-10 px-4 border border-fg-muted text-ds-label text-fg hover:bg-fg hover:text-surface-page">
                                {slugBusy ? 'Saving…' : 'Change'}
                            </button>
                        )}
                    </div>
                </Field>
                <Select label="Brand" value={data.manufacturer_id} onCommit={set('manufacturer_id')} options={brandOptions} error={errors.manufacturer_id} clearable={false} placeholder="Pick a brand" />
                <Segmented label="Form factor" value={data.form_factor} onCommit={set('form_factor')} options={FORM_FACTORS.map(f => ({ value: f, label: f }))} />
                <Select label="Category" value={data.device_category} onCommit={set('device_category')} options={CATEGORIES} clearable={false} />
                <Select label="Release status" value={data.release_status} onCommit={set('release_status')} options={RELEASE} clearable={false} />
                <Group title="On the site" />
                <Segmented label="Visibility" value={data.status} onCommit={(v) => v && set('status')(v)} options={[...STATUSES]}
                    hint={errors.status ? <span className="text-status-error">{errors.status}</span> : 'Only published consoles show on the site.'} />
                <PublishChecklist console={initialConsole} data={data} links={initialLinks} />
                <div className="md:pt-7">
                    <Switch label="Featured on the home page" checked={!!data.is_featured} onCommit={set('is_featured')} />
                </div>
                <Group title="Shops" />
                <Switch label="Not sold on Amazon" checked={!!data.not_on_amazon} onCommit={set('not_on_amazon')}
                    hint="Tick when Amazon doesn’t sell it. The console report stops listing it as missing." />
                <Switch label="Not sold on AliExpress" checked={!!data.not_on_aliexpress} onCommit={set('not_on_aliexpress')}
                    hint="Tick when AliExpress doesn’t sell it. The console report stops listing it as missing." />
                <Group title="Official page" />
                <TextInput label="Official page" type="url" mono wide value={data.official_url} onCommit={set('official_url')}
                    placeholder="https://…" error={errors.official_url}
                    hint="Optional. The maker's own page for this console. Shows under Links on the console page." />
                <TextInput label="Archived official page" type="url" mono wide value={data.archived_official_url} onCommit={set('archived_official_url')}
                    placeholder="https://web.archive.org/web/…" error={errors.archived_official_url}
                    hint="Optional. A saved copy of the maker's own page for this console, from the Wayback Machine. Shows under Links on the console page." />
            </Section>

            <Section title="Photos" {...sec('cs-photos')} {...count(['image_url'])}>
                <ImageField label="Main photo" value={data.image_url} onCommit={set('image_url')}
                    hint={errors.image_url ? <span className="text-status-error">{errors.image_url}</span> : 'Needed to publish. Used on cards, the console page and share images.'} />
                <Group title="Gallery" />
                <ConsoleGalleryManager consoleId={initialConsole.id} />
            </Section>

            <Section title="Description and verdict" {...sec('cs-words')} {...count(['description', 'pros', 'cons'])}>
                <TextArea label="Description" value={data.description} rows={7}
                    onCommit={(v) => { set('description')(v); setSummaryNote(null); }}
                    aside={
                        <span className="flex items-center gap-3">
                            <span className="tabular-nums">{words ? `${words.split(/\s+/).length} words` : 'Empty'}</span>
                            <button type="button" onClick={draftSummary} className="text-page hover:text-fg">{words ? 'Redraft from specs' : 'Draft from specs'}</button>
                        </span>
                    }
                    hint={summaryNote || 'Shown at the top of the console page. Unique words here are what search engines index.'} />
                <TextArea label="Pros" wide={false} rows={5} value={Array.isArray(data.pros) ? data.pros.join('\n') : ''}
                    onCommit={(v) => { set('pros')(toLines(v)); setProsNote(null); }} placeholder="One per line"
                    aside={<button type="button" onClick={draftProsCons} className="text-page hover:text-fg">{filled(data.pros) || filled(data.cons) ? 'Redraft both from specs' : 'Draft both from specs'}</button>} />
                <TextArea label="Cons" wide={false} rows={5} value={Array.isArray(data.cons) ? data.cons.join('\n') : ''}
                    onCommit={(v) => { set('cons')(toLines(v)); setProsNote(null); }} placeholder="One per line" />
                <p className="col-span-full -mt-2 text-ds-caption text-fg-muted">{prosNote || 'Shown on the console page under About. Empty boxes show nothing.'}</p>
            </Section>

            <Section title="Score inputs" hint="Two hand-set parts of the Circuit Score" {...sec('cs-finder')} {...count(['setup_ease_score', 'community_score'])}>
                <Segmented label="Setup ease" value={data.setup_ease_score != null ? String(data.setup_ease_score) : null}
                    onCommit={(v) => set('setup_ease_score')(v ? Number(v) : null)} options={SCORES} hint="1 is fiddly, 5 works out of the box." />
                <Segmented label="Community" value={data.community_score != null ? String(data.community_score) : null}
                    onCommit={(v) => set('community_score')(v ? Number(v) : null)} options={SCORES} hint="1 is nobody, 5 is big and active." />
            </Section>

            <Section title="Cartridges and extras" {...sec('cs-extras')}>
                <div className="col-span-full">
                    <Switch label="Has a cartridge slot" checked={!!data.has_cartridge_slot} onCommit={set('has_cartridge_slot')} />
                </div>
                {!!data.has_cartridge_slot &&
                    <TextInput label="Cartridge types" value={data.supported_cartridge_types} onCommit={set('supported_cartridge_types')} placeholder="e.g. Game Boy, GBA" />}
                <TextInput label="Special chassis features" value={data.chassis_features} onCommit={set('chassis_features')} placeholder="e.g. dual screen, swivel" />
            </Section>

            <Section title="Buy and review links" hint="Amazon IDs per variant, shop and review links" {...sec('cs-links')}>
                <ConsoleCommerceSection console={initialConsole} initialLinks={initialLinks} onChanged={onLinksChanged} />
            </Section>

            {initialConsole.status === 'draft' && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={handleDelete}
                        className="h-10 px-4 border border-status-error text-status-error text-ds-label hover:bg-status-error hover:text-surface-page">
                        Delete this draft
                    </button>
                    <span className="text-ds-caption text-fg-muted">Only drafts can be deleted. Its variants go with it.</span>
                </div>
            )}
        </div>
    );
}

/* What a console should have before it goes live. Only the photo blocks publishing; the
 * rest is a reminder so nothing is found missing later on the console report.
 * Console fields (photo, text, shop switches) update as you edit; variant and link items
 * are read when the page loads. */
const GRADE_KEYS = new Set(['master_system', 'xbox', 'wii_u', 'xbox_360']);
const NOT_A_GRADE = new Set(['', 'n/a', 'na', 'untested', 'unknown', 'not tested']);

function PublishChecklist({ console: c, data, links }: { console: ConsoleDetails; data: Record<string, any>; links: LinkReviewRow[] }) {
    const variants: any[] = (c as any).variants || [];
    const kind = data.device_category || (c as any).device_category;
    const original = kind === 'legacy' || kind === 'fpga';
    const discontinued = data.release_status === 'discontinued';

    const hasChip = variants.some(v => v.chip_id || String(v.soc_name ?? '').trim());
    const hasPrice = variants.some(v => Number(v.price_launch_usd) > 0);
    const hasGrades = variants.some(v => {
        const p = Array.isArray(v.emulation_profiles) ? v.emulation_profiles[0] : (v.emulation_profiles ?? v.emulation_profile);
        if (!p) return false;
        return Object.entries(p).some(([k, val]) => (k.endsWith('_state') || GRADE_KEYS.has(k)) && typeof val === 'string'
            && !NOT_A_GRADE.has(val.trim().toLowerCase()));
    });
    const hasBuy = discontinued
        || variants.some(v => String(v.amazon_asin ?? '').trim())
        || links.some(l => l.approved && l.kind === 'vendor')
        || (data.not_on_amazon && data.not_on_aliexpress);

    const items: { ok: boolean; label: string; must?: boolean }[] = [
        { ok: filled(data.image_url), label: 'Main photo', must: true },
        { ok: variants.length > 0, label: 'At least one variant' },
        { ok: hasPrice, label: 'Launch price' },
        { ok: hasChip, label: 'Chip' },
        { ok: hasBuy, label: discontinued ? 'Buy link (not needed, discontinued)' : 'Amazon or AliExpress link, or both "Not sold" switches on' },
        ...(original ? [] : [{ ok: hasGrades, label: 'Play grades' }]),
        { ok: filled(String(data.description ?? '').trim()), label: 'Description' },
    ];
    const missing = items.filter(i => !i.ok).length;

    return (
        <div className="col-span-full border border-line bg-surface-card px-4 py-3">
            <p className="text-ds-label font-normal text-fg mb-2">
                {missing === 0 ? 'Ready to publish: everything is in' : `Ready to publish: ${missing} missing`}
            </p>
            <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                {items.map(i => (
                    <li key={i.label} className={`flex items-center gap-2 text-ds-caption ${i.ok ? 'text-fg-secondary' : i.must ? 'text-status-error' : 'text-status-warning'}`}>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${i.ok ? 'bg-status-success' : i.must ? 'bg-status-error' : 'bg-status-warning'}`} aria-hidden="true" />
                        <span>{i.label}{!i.ok && i.must ? ' (needed to publish)' : ''}</span>
                        <span className="sr-only">{i.ok ? 'done' : 'missing'}</span>
                    </li>
                ))}
            </ul>
            <p className="mt-2 text-ds-caption text-fg-muted">Only the photo is required. Variant and link items refresh when you reload the page.</p>
        </div>
    );
}
