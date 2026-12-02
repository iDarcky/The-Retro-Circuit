'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { updateManufacturer, deleteManufacturer } from '@/app/actions';
import { markBrandCheckedAndNext } from '@/app/actions/admin-hub';
import { setChecked } from '@/app/actions/checked';
import ImageUpload from '../ui/ImageUpload';
import { useAdminFocus } from './shell/AdminShell';
import {
    AdminPage, AdminTitle, Crumbs, StatusChip, EditorSection, SaveBar, SaveIndicator,
    adminInputClass, adminTextareaClass, adminLabelClass, adminNoteClass, adminErrorClass,
    isFilled, mainBtn, outlineBtn, type SaveState,
} from './shell/ui';

/**
 * A brand, edited the way a console is: sections with counters, saved a moment after
 * each change, and a "checked, next" button that walks the unchecked brands in order.
 */

const EDITABLE = ['name', 'country', 'founded_year', 'website', 'brand_color', 'image_url', 'tagline', 'description', 'who_its_for', 'known_for', 'key_franchises'] as const;
type Key = typeof EDITABLE[number];
const pick = (b: any) => Object.fromEntries(EDITABLE.map(k => [k, b?.[k] ?? null])) as Record<Key, any>;
const toLines = (s: string) => { const a = s.split('\n').map(x => x.trim()).filter(Boolean); return a.length ? a : null; };

type BrandConsole = { id: string; name: string; slug: string; status: string | null; checked_at: string | null; image_url: string | null };

export default function BrandEditor({ initialBrand, consoles }: { initialBrand: any; consoles: BrandConsole[] }) {
    const router = useRouter();
    const { focus, setFocus } = useAdminFocus();
    const b = initialBrand;

    const [data, setData] = useState<Record<Key, any>>(() => pick(b));
    const [knownText, setKnownText] = useState((b.known_for || []).join('\n'));
    const [errors, setErrors] = useState<Partial<Record<Key | 'slug', string>>>({});
    const [open, setOpen] = useState<Record<string, boolean>>({ basics: true, logo: true, words: true, consoles: true });
    const [save, setSave] = useState<{ state: SaveState; message?: string }>({ state: 'idle' });
    const [checkedAt, setCheckedAt] = useState<string | null>(b.checked_at ?? null);
    const [busy, setBusy] = useState(false);
    const [slugDraft, setSlugDraft] = useState(b.slug);

    const onStatus = useCallback((state: SaveState, message?: string) => setSave({ state, message }), []);
    const saved = useRef(pick(b));
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latest = useRef(data);
    latest.current = data;

    const persist = async () => {
        const d = latest.current;
        const e: Partial<Record<Key, string>> = {};
        if (!String(d.name || '').trim()) e.name = 'A brand needs a name.';
        if (d.tagline && String(d.tagline).length > 120) e.tagline = 'Keep the tagline under 120 characters.';
        if (d.founded_year && !/^\d{4}$/.test(String(d.founded_year))) e.founded_year = 'A four-digit year.';
        if (d.brand_color && !/^#[0-9a-fA-F]{6}$/.test(String(d.brand_color))) e.brand_color = 'A hex colour like #ff6600.';
        setErrors(e);
        if (Object.keys(e).length) { onStatus('error', `Not saved: ${Object.values(e)[0]}`); return; }

        const diff: Record<string, any> = {};
        for (const k of EDITABLE) if (JSON.stringify(d[k]) !== JSON.stringify(saved.current[k])) diff[k] = d[k];
        if ('founded_year' in diff) diff.founded_year = diff.founded_year ? Number(diff.founded_year) : null;
        if (!Object.keys(diff).length) { onStatus('saved'); return; }

        onStatus('saving');
        const res = await updateManufacturer(b.id, diff as any);
        if (!res.success) { onStatus('error', `Not saved: ${res.message}`); return; }
        saved.current = { ...saved.current, ...diff };
        onStatus('saved');
    };
    const persistRef = useRef(persist);
    persistRef.current = persist;

    const set = (k: Key, v: any) => {
        setData(prev => ({ ...prev, [k]: v }));
        setErrors(prev => ({ ...prev, [k]: undefined }));
        onStatus('dirty');
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => { void persistRef.current(); }, 1000);
    };

    useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); void persistRef.current(); } }, []);
    useEffect(() => {
        const h = (e: BeforeUnloadEvent) => { if (save.state === 'dirty' || save.state === 'saving') e.preventDefault(); };
        window.addEventListener('beforeunload', h);
        return () => window.removeEventListener('beforeunload', h);
    }, [save.state]);

    const saveSlug = async () => {
        const s = slugDraft.trim();
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) { setErrors(p => ({ ...p, slug: 'Use a-z, 0-9 and single dashes.' })); return; }
        if (!window.confirm(`Changing the address breaks links to /fabricators/${b.slug} unless a redirect is added. Change it?`)) return;
        const res = await updateManufacturer(b.id, { slug: s } as any);
        if (!res.success) { setErrors(p => ({ ...p, slug: res.message })); return; }
        router.replace(`/admin/fabricators/${s}`);
    };

    const checkAndNext = async () => {
        setBusy(true);
        const res = await markBrandCheckedAndNext(b.id);
        setBusy(false);
        if (!res.ok) { onStatus('error', res.message); return; }
        setCheckedAt(new Date().toISOString());
        if (res.nextSlug && res.nextSlug !== b.slug) router.push(`/admin/fabricators/${res.nextSlug}`);
        else onStatus('saved', 'Checked. Nothing left to check.');
    };
    const uncheck = async () => {
        setBusy(true);
        const res = await setChecked('brand', b.id, false);
        setBusy(false);
        if (!res.ok) onStatus('error', res.message); else setCheckedAt(null);
    };
    const remove = async () => {
        if (!window.confirm(`Delete the brand "${b.name}"? This cannot be undone.`)) return;
        const res = await deleteManufacturer(b.id);
        if (res.success) router.push('/admin/fabricators');
        else onStatus('error', res.message || 'Could not delete');
    };

    const grid = focus ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4';
    const count = (keys: Key[]) => ({ filled: keys.filter(k => isFilled(data[k])).length, total: keys.length });
    const toggle = (id: string) => setOpen(p => ({ ...p, [id]: !p[id] }));
    const err = (k: Key | 'slug') => errors[k] ? <p className={adminErrorClass}>{errors[k]}</p> : null;
    const field = (k: Key, label: string, opts: { type?: string; placeholder?: string; note?: string } = {}) => (
        <div>
            <label className={adminLabelClass} htmlFor={`b-${k}`}>{label}</label>
            <input id={`b-${k}`} type={opts.type || 'text'} autoComplete="off" data-1p-ignore data-lpignore="true"
                className={`${adminInputClass} ${errors[k] ? '!border-status-error' : ''}`} value={data[k] ?? ''} placeholder={opts.placeholder}
                onChange={(e) => set(k, e.target.value || null)} />
            {opts.note && <p className={adminNoteClass}>{opts.note}</p>}
            {err(k)}
        </div>
    );
    const published = consoles.filter(c => c.status === 'published').length;

    return (
        <AdminPage>
            <div className={focus ? '' : 'max-w-[1200px]'}>
                {!focus && <Crumbs items={[{ label: 'Hub', href: '/admin' }, { label: 'Brands', href: '/admin/fabricators' }, { label: b.name }]} />}
                <AdminTitle
                    small={focus}
                    sub={
                        <span className="flex flex-wrap items-center gap-2">
                            <span>{consoles.length} console{consoles.length === 1 ? '' : 's'}, {published} live</span>
                            {published === 0 && <span className="text-status-warning">No public page until a console is published</span>}
                            <span className="text-fg-muted">·</span>
                            <span className={checkedAt ? 'text-status-success' : 'text-fg-muted'}>
                                {checkedAt ? `Checked ${new Date(checkedAt).toLocaleDateString()}` : 'Not checked yet'}
                            </span>
                        </span>
                    }
                    actions={
                        <>
                            <button type="button" className={outlineBtn} onClick={() => setFocus(!focus)}>{focus ? 'Exit focus' : 'Focus'}</button>
                            {published > 0 && <a className={outlineBtn} href={`/fabricators/${b.slug}`} target="_blank" rel="noreferrer">View live ↗</a>}
                        </>
                    }
                >
                    {data.name || b.name}
                </AdminTitle>

                <EditorSection id="b-basics" title="Basics" {...count(['name', 'country', 'founded_year', 'website', 'brand_color'])}
                    open={!!open.basics} onToggle={() => toggle('basics')}>
                    <div className={grid}>
                        {field('name', 'Brand name')}
                        <div>
                            <label className={adminLabelClass} htmlFor="b-slug">Page address</label>
                            <div className="flex gap-2">
                                <span className="hidden sm:flex items-center text-ds-label text-fg-muted font-mono">/fabricators/</span>
                                <input id="b-slug" className={`${adminInputClass} font-mono`} value={slugDraft}
                                    onChange={(e) => { setSlugDraft(e.target.value.toLowerCase()); setErrors(p => ({ ...p, slug: undefined })); }} />
                                {slugDraft !== b.slug && <button type="button" className={outlineBtn} onClick={saveSlug}>Change</button>}
                            </div>
                            <p className={adminNoteClass}>Not autosaved: changing it moves the page.</p>
                            {err('slug')}
                        </div>
                        {field('country', 'Country', { placeholder: 'e.g. China' })}
                        {field('founded_year', 'Founded', { placeholder: 'YYYY' })}
                        {field('website', 'Website', { type: 'url', placeholder: 'https://' })}
                        <div>
                            <label className={adminLabelClass} htmlFor="b-brand_color">Brand colour</label>
                            <div className="flex gap-2">
                                <span className="relative w-10 h-10 shrink-0 border border-line-strong" style={{ backgroundColor: data.brand_color || '#000000' }}>
                                    <input type="color" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" tabIndex={-1} aria-hidden="true"
                                        value={data.brand_color || '#000000'} onChange={(e) => set('brand_color', e.target.value)} />
                                </span>
                                <input id="b-brand_color" className={`${adminInputClass} font-mono`} value={data.brand_color ?? ''} placeholder="#RRGGBB" maxLength={7}
                                    onChange={(e) => set('brand_color', e.target.value || null)} />
                            </div>
                            {err('brand_color')}
                        </div>
                    </div>
                </EditorSection>

                <EditorSection id="b-logo" title="Logo" {...count(['image_url'])} open={!!open.logo} onToggle={() => toggle('logo')}>
                    <ImageUpload value={data.image_url} onChange={(url) => set('image_url', url || null)} />
                </EditorSection>

                <EditorSection id="b-words" title="About the brand" {...count(['tagline', 'description', 'who_its_for', 'known_for', 'key_franchises'])}
                    open={!!open.words} onToggle={() => toggle('words')}>
                    <div className="space-y-4">
                        {field('tagline', 'Tagline', { note: 'One short line under the brand name, up to 120 characters.' })}
                        <div>
                            <label className={adminLabelClass} htmlFor="b-description">Description</label>
                            <textarea id="b-description" rows={5} className={adminTextareaClass} value={data.description ?? ''}
                                onChange={(e) => set('description', e.target.value || null)} />
                        </div>
                        <div>
                            <label className={adminLabelClass} htmlFor="b-who">Who it is for</label>
                            <textarea id="b-who" className={adminTextareaClass} value={data.who_its_for ?? ''}
                                onChange={(e) => set('who_its_for', e.target.value || null)} />
                        </div>
                        <div className={grid}>
                            <div>
                                <label className={adminLabelClass} htmlFor="b-known">Known for, one per line</label>
                                <textarea id="b-known" className={adminTextareaClass} value={knownText}
                                    onChange={(e) => { setKnownText(e.target.value); set('known_for', toLines(e.target.value)); }} />
                            </div>
                            {field('key_franchises', 'Key product lines', { placeholder: 'e.g. RG35XX, RG Cube', note: 'Comma separated.' })}
                        </div>
                    </div>
                </EditorSection>

                <EditorSection id="b-consoles" title={`Consoles (${consoles.length})`} open={!!open.consoles} onToggle={() => toggle('consoles')}>
                    {consoles.length === 0 ? (
                        <p className="text-ds-label font-normal text-fg-muted">No consoles yet.</p>
                    ) : (
                        <ul className="divide-y divide-line border border-line">
                            {consoles.map(c => (
                                <li key={c.id}>
                                    <Link href={`/admin/consoles/${c.slug}`} className="flex items-center gap-3 px-3 h-11 hover:bg-surface-raised">
                                        <span className="text-ds-body text-fg truncate">{c.name}</span>
                                        {c.checked_at && <span className="text-status-success" aria-label="Checked">✓</span>}
                                        {!c.image_url && <span className="text-ds-caption text-status-warning">No photo</span>}
                                        <span className="ml-auto"><StatusChip status={c.status} /></span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </EditorSection>

                {consoles.length === 0 && (
                    <button type="button" onClick={remove}
                        className="mt-4 inline-flex h-10 items-center px-4 border border-rose-400/40 text-status-error text-ds-label hover:bg-status-error hover:text-surface-page">
                        Delete this brand
                    </button>
                )}

                <SaveBar>
                    <SaveIndicator state={save.state} message={save.message} />
                    <span className="ml-auto flex flex-wrap gap-2">
                        {checkedAt && <button type="button" className={outlineBtn} onClick={uncheck} disabled={busy}>Mark unchecked</button>}
                        <button type="button" className={mainBtn} onClick={checkAndNext} disabled={busy || save.state === 'dirty' || save.state === 'saving'}>
                            {busy ? 'Working…' : 'Mark as checked, next unchecked →'}
                        </button>
                    </span>
                </SaveBar>
            </div>
        </AdminPage>
    );
}
