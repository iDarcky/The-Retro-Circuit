'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ConsoleDetails, Manufacturer } from '../../lib/types';
import { updateConsole, deleteConsole } from '../../app/actions/consoles';
import { buildSummary } from '../../lib/scoring/verdict';
import ImageUpload from '../ui/ImageUpload';
import ConsoleGalleryManager from './ConsoleGalleryManager';
import ConsoleCommerceSection from './ConsoleCommerceSection';
import type { LinkReviewRow } from '../../app/actions/commerce';
import {
    adminInputClass, adminTextareaClass, adminLabelClass, adminNoteClass, adminErrorClass,
    EditorSection, isFilled, outlineBtn, type SaveState,
} from './shell/ui';

/**
 * What every variant of a console shares: name, brand, photo, words, buy links. Saves a
 * moment after each change and sends only the fields that changed, so a status change is
 * one deliberate write and nothing else rides along with it.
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
];
const RELEASE = [
    { value: 'released', label: 'Released' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'rumoured', label: 'Rumoured' },
    { value: 'discontinued', label: 'Discontinued' },
];
export const FORM_FACTORS = ['Horizontal', 'Vertical', 'Clamshell', 'Other'];

/** Console columns this editor writes. Anything else on the row is left alone. */
const EDITABLE = [
    'name', 'manufacturer_id', 'form_factor', 'device_category', 'status', 'release_status', 'is_featured',
    'image_url', 'description', 'pros', 'cons', 'setup_ease_score', 'community_score',
    'has_cartridge_slot', 'supported_cartridge_types', 'chassis_features',
] as const;
type Key = typeof EDITABLE[number];

const pick = (c: any) => Object.fromEntries(EDITABLE.map(k => [k, c?.[k] ?? null])) as Record<Key, any>;
const linesOf = (v: any): string => (Array.isArray(v) ? v.join('\n') : '');
const toLines = (s: string): string[] | null => {
    const out = s.split('\n').map(l => l.trim()).filter(Boolean);
    return out.length ? out : null;
};

export const CONSOLE_SECTIONS = [
    { id: 'cs-basics', title: 'Basics' },
    { id: 'cs-photos', title: 'Photos' },
    { id: 'cs-words', title: 'Description and verdict' },
    { id: 'cs-finder', title: 'Finder traits' },
    { id: 'cs-extras', title: 'Cartridges and extras' },
    { id: 'cs-links', title: 'Buy and review links' },
];

export default function ConsoleDetailsEditor({
    initialConsole, manufacturers, initialLinks, onStatus, narrow = false,
}: {
    initialConsole: ConsoleDetails;
    manufacturers: Manufacturer[];
    initialLinks: LinkReviewRow[];
    onStatus: (state: SaveState, message?: string) => void;
    narrow?: boolean;
}) {
    const router = useRouter();
    const [data, setData] = useState<Record<Key, any>>(() => pick(initialConsole));
    const [errors, setErrors] = useState<Partial<Record<Key | 'slug', string>>>({});
    const [open, setOpen] = useState<Record<string, boolean>>({ 'cs-basics': true, 'cs-photos': true, 'cs-words': true });
    const [prosText, setProsText] = useState(linesOf((initialConsole as any).pros));
    const [consText, setConsText] = useState(linesOf((initialConsole as any).cons));
    const [summaryNote, setSummaryNote] = useState<string | null>(null);

    // Changing the slug changes the page address, so it is never autosaved.
    const [slugDraft, setSlugDraft] = useState(initialConsole.slug);
    const [slugBusy, setSlugBusy] = useState(false);

    const saved = useRef<Record<Key, any>>(pick(initialConsole));
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latest = useRef(data);
    latest.current = data;

    const validate = (d: Record<Key, any>) => {
        const e: Partial<Record<Key, string>> = {};
        if (!String(d.name || '').trim()) e.name = 'A console needs a name.';
        if (!d.manufacturer_id) e.manufacturer_id = 'Pick a brand.';
        if (d.status === 'published' && !d.image_url) e.status = 'Add a photo before publishing.';
        return e;
    };

    const save = async () => {
        const d = latest.current;
        const e = validate(d);
        setErrors(prev => ({ ...e, slug: prev.slug }));
        if (Object.keys(e).length) { onStatus('error', `Not saved: ${Object.values(e)[0]}`); return; }

        const diff: Record<string, any> = {};
        for (const k of EDITABLE) if (JSON.stringify(d[k]) !== JSON.stringify(saved.current[k])) diff[k] = d[k];
        if (!Object.keys(diff).length) { onStatus('saved'); return; }

        onStatus('saving');
        const res = await updateConsole(initialConsole.id, diff as any);
        if (!res.success) { onStatus('error', `Not saved: ${res.message}`); return; }
        saved.current = { ...saved.current, ...diff };
        onStatus('saved', diff.status === 'published' ? 'Published' : undefined);
        if ('status' in diff || 'name' in diff || 'manufacturer_id' in diff) router.refresh();
    };
    const saveRef = useRef(save);
    saveRef.current = save;

    const set = (k: Key, v: any) => {
        setData(prev => ({ ...prev, [k]: v }));
        setErrors(prev => ({ ...prev, [k]: undefined }));
        onStatus('dirty');
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => { void saveRef.current(); }, 1000);
    };

    useEffect(() => () => {
        if (timer.current) { clearTimeout(timer.current); void saveRef.current(); }
    }, []);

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
        const prices = variants.map((v: any) => v.price_avg_usd || v.price_launch_usd || 0).filter((p: number) => p > 0);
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
        set('description', text);
        setSummaryNote('Drafted from the specs. Rewrite anything opinionated by hand.');
    };

    const handleDelete = async () => {
        if (!window.confirm(`Delete "${initialConsole.name}" and all its variants? This cannot be undone.`)) return;
        const res = await deleteConsole(initialConsole.id);
        if (res.success) router.push('/admin/consoles');
        else onStatus('error', res.message || 'Could not delete');
    };

    const count = (keys: Key[]) => ({ filled: keys.filter(k => isFilled(data[k])).length, total: keys.length });
    const grid = narrow ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4';
    const toggle = (id: string) => setOpen(p => ({ ...p, [id]: !p[id] }));
    const err = (k: Key | 'slug') => errors[k] ? <p className={adminErrorClass}>{errors[k]}</p> : null;
    const errBorder = (k: Key | 'slug') => errors[k] ? '!border-status-error' : '';

    const select = (k: Key, label: string, options: { value: string; label: string }[], allowEmpty = false) => (
        <div>
            <label className={adminLabelClass} htmlFor={`c-${k}`}>{label}</label>
            <select id={`c-${k}`} className={`${adminInputClass} ${errBorder(k)}`} value={data[k] ?? ''}
                onChange={(e) => set(k, e.target.value || null)}>
                {allowEmpty && <option value="">Not set</option>}
                {data[k] && !options.some(o => o.value === data[k]) && <option value={data[k]}>{data[k]}</option>}
                {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {err(k)}
        </div>
    );
    const text = (k: Key, label: string, placeholder?: string, note?: string) => (
        <div>
            <label className={adminLabelClass} htmlFor={`c-${k}`}>{label}</label>
            <input id={`c-${k}`} type="text" autoComplete="off" data-lpignore="true" data-1p-ignore
                className={`${adminInputClass} ${errBorder(k)}`} value={data[k] ?? ''} placeholder={placeholder}
                onChange={(e) => set(k, e.target.value || null)} />
            {note && <p className={adminNoteClass}>{note}</p>}
            {err(k)}
        </div>
    );
    const check = (k: Key, label: string) => (
        <label className="flex items-center gap-3 h-10 px-3 border border-line-strong cursor-pointer hover:border-fg-muted text-ds-label font-normal text-fg self-end">
            <input type="checkbox" checked={!!data[k]} onChange={() => set(k, !data[k])} className="w-4 h-4 accent-violet-500" />
            {label}
        </label>
    );
    const score = (k: Key, label: string, note: string) => (
        <div>
            <label className={adminLabelClass} htmlFor={`c-${k}`}>{label}</label>
            <select id={`c-${k}`} className={adminInputClass} value={data[k] ?? ''}
                onChange={(e) => set(k, e.target.value ? Number(e.target.value) : null)}>
                <option value="">Not set</option>
                {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <p className={adminNoteClass}>{note}</p>
        </div>
    );
    const words = String(data.description || '').trim();

    return (
        <div>
            <EditorSection id="cs-basics" title="Basics" {...count(['name', 'manufacturer_id', 'form_factor', 'device_category', 'release_status'])}
                open={!!open['cs-basics']} onToggle={() => toggle('cs-basics')}>
                <div className={grid}>
                    {text('name', 'Console name')}
                    <div>
                        <label className={adminLabelClass} htmlFor="c-slug">Page address</label>
                        <div className="flex gap-2">
                            <span className="hidden sm:flex items-center text-ds-label text-fg-muted font-mono">/consoles/</span>
                            <input id="c-slug" type="text" autoComplete="off" className={`${adminInputClass} font-mono ${errBorder('slug')}`}
                                value={slugDraft} onChange={(e) => { setSlugDraft(e.target.value.toLowerCase()); setErrors(p => ({ ...p, slug: undefined })); }} />
                            {slugDraft !== initialConsole.slug && (
                                <button type="button" className={outlineBtn} onClick={saveSlug} disabled={slugBusy}>{slugBusy ? 'Saving…' : 'Change'}</button>
                            )}
                        </div>
                        <p className={adminNoteClass}>Not autosaved: changing it moves the page.</p>
                        {err('slug')}
                    </div>
                    {select('manufacturer_id', 'Brand', manufacturers.map(m => ({ value: m.id, label: m.name })), true)}
                    {select('form_factor', 'Form factor', FORM_FACTORS.map(f => ({ value: f, label: f })), true)}
                    {select('device_category', 'Category', CATEGORIES)}
                    {select('release_status', 'Release status', RELEASE)}
                    {select('status', 'Visibility', STATUSES)}
                    {check('is_featured', 'Featured on the home page')}
                </div>
            </EditorSection>

            <EditorSection id="cs-photos" title="Photos" {...count(['image_url'])}
                open={!!open['cs-photos']} onToggle={() => toggle('cs-photos')}>
                <div className="space-y-6">
                    <div>
                        <span className={adminLabelClass}>Main photo</span>
                        <ImageUpload value={data.image_url} onChange={(url) => set('image_url', url || null)} />
                        <p className={adminNoteClass}>Needed to publish. Used on cards, the console page and share images.</p>
                        {err('image_url')}
                    </div>
                    <div>
                        <span className={adminLabelClass}>Gallery</span>
                        <ConsoleGalleryManager consoleId={initialConsole.id} />
                    </div>
                </div>
            </EditorSection>

            <EditorSection id="cs-words" title="Description and verdict" {...count(['description', 'pros', 'cons'])}
                open={!!open['cs-words']} onToggle={() => toggle('cs-words')}>
                <div className="space-y-4">
                    <div>
                        <div className="flex items-end justify-between gap-3 mb-1.5">
                            <label className="text-ds-label font-normal text-fg-secondary" htmlFor="c-description">Description</label>
                            <button type="button" onClick={draftSummary} className="text-ds-label font-normal text-page hover:text-fg">
                                {words ? 'Redraft from specs' : 'Draft from specs'}
                            </button>
                        </div>
                        <textarea id="c-description" rows={6} className={adminTextareaClass} value={data.description ?? ''}
                            onChange={(e) => { set('description', e.target.value || null); setSummaryNote(null); }} />
                        <p className={`${adminNoteClass} flex justify-between gap-3`}>
                            <span>{summaryNote || 'Shown at the top of the console page. Unique words here are what search engines index.'}</span>
                            <span className="tabular-nums shrink-0">{words ? `${words.split(/\s+/).length} words` : 'Empty'}</span>
                        </p>
                    </div>
                    <div className={narrow ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 md:grid-cols-2 gap-5'}>
                        <div>
                            <label className={adminLabelClass} htmlFor="c-pros">Pros, one per line</label>
                            <textarea id="c-pros" className={adminTextareaClass} value={prosText}
                                onChange={(e) => { setProsText(e.target.value); set('pros', toLines(e.target.value)); }} />
                        </div>
                        <div>
                            <label className={adminLabelClass} htmlFor="c-cons">Cons, one per line</label>
                            <textarea id="c-cons" className={adminTextareaClass} value={consText}
                                onChange={(e) => { setConsText(e.target.value); set('cons', toLines(e.target.value)); }} />
                        </div>
                    </div>
                    <p className={adminNoteClass}>Pros and cons are saved but the console page does not show them yet.</p>
                </div>
            </EditorSection>

            <EditorSection id="cs-finder" title="Finder traits" {...count(['setup_ease_score', 'community_score'])}
                open={!!open['cs-finder']} onToggle={() => toggle('cs-finder')}>
                <div className={grid}>
                    {score('setup_ease_score', 'Setup ease', '1 is fiddly, 5 works out of the box. Part of the Circuit Score.')}
                    {score('community_score', 'Community', '1 is nobody, 5 is big and active. Part of the Circuit Score.')}
                </div>
            </EditorSection>

            <EditorSection id="cs-extras" title="Cartridges and extras"
                open={!!open['cs-extras']} onToggle={() => toggle('cs-extras')}>
                <div className={grid}>
                    {check('has_cartridge_slot', 'Has a cartridge slot')}
                    {data.has_cartridge_slot ? text('supported_cartridge_types', 'Cartridge types', 'e.g. Game Boy, GBA') : <span className="hidden md:block" />}
                    {text('chassis_features', 'Special chassis features', 'e.g. dual screen, swivel')}
                </div>
            </EditorSection>

            <EditorSection id="cs-links" title="Buy and review links" hint="Amazon IDs per variant, shop and review links"
                open={!!open['cs-links']} onToggle={() => toggle('cs-links')}>
                <ConsoleCommerceSection console={initialConsole} initialLinks={initialLinks} />
            </EditorSection>

            {initialConsole.status === 'draft' && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={handleDelete}
                        className="inline-flex h-10 items-center px-4 border border-rose-400/40 text-status-error text-ds-label hover:bg-status-error hover:text-surface-page">
                        Delete this draft
                    </button>
                    <span className={adminNoteClass}>Only drafts can be deleted.</span>
                </div>
            )}
        </div>
    );
}
