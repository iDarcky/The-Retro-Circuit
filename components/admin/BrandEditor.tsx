'use client';

import { useCallback, useState } from 'react';
import Link from './shell/AdminLink';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { updateManufacturer, deleteManufacturer } from '@/app/actions';
import { markBrandCheckedAndNext } from '@/app/actions/admin-hub';
import { setChecked } from '@/app/actions/checked';
import { useAdminFocus } from './shell/AdminShell';
import { StatusChip } from './shell/ui';
import { TextInput, TextArea, NumberInput, Field, noAutofill } from './kit/fields';
import { ImageField } from './kit/ImageField';
import { Section, SaveStatus, ShowMore, type SaveState } from './kit/layout';
import { buttonClass } from '../ds/Button';
import { useSaveQueue } from '@/lib/hooks/useSaveQueue';
import { Panel, StatRow, StatTile } from './kit/stats';
import { Meter } from './kit/charts';
import { MoreRows, ROW, TD, TDN, TableBox, Th, Thumb } from './kit/table';
import { WhatsLeft } from './editor/rail';
import { BrandMark } from './FabricatorClient';
import { NO_NUMBERS, doneState, doneWords, num, type CatalogueRow, type Numbers } from '@/lib/admin/stats';

/**
 * A brand, edited the way a console is: kit fields that save one at a time when you
 * leave them, sections with counters, and "checked, next" walking the unchecked brands.
 */

const EDITABLE = ['name', 'country', 'founded_year', 'website', 'brand_color', 'image_url', 'tagline', 'description', 'who_its_for', 'known_for', 'key_franchises'] as const;
type Key = typeof EDITABLE[number];
const pick = (b: any) => Object.fromEntries(EDITABLE.map(k => [k, b?.[k] ?? null])) as Record<Key, any>;
const filled = (v: unknown) => !(v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0));
const toLines = (s: string | null) => { const a = (s ?? '').split('\n').map(x => x.trim()).filter(Boolean); return a.length ? a : null; };

export default function BrandEditor({ initialBrand, consoles, numbers }: { initialBrand: any; consoles: CatalogueRow[]; numbers: Numbers | null }) {
    const router = useRouter();
    const { focus, setFocus } = useAdminFocus();
    const b = initialBrand;

    const [data, setData] = useState<Record<Key, any>>(() => pick(b));
    const [errors, setErrors] = useState<Partial<Record<Key | 'slug', string>>>({});
    const [open, setOpen] = useState<Record<string, boolean>>({});
    const [save, setSave] = useState<{ state: SaveState; message?: string }>({ state: 'idle' });
    const [checkedAt, setCheckedAt] = useState<string | null>(b.checked_at ?? null);
    const [busy, setBusy] = useState(false);
    const [limit, setLimit] = useState(10);
    const [liveLimit, setLiveLimit] = useState(10);
    const [slugDraft, setSlugDraft] = useState(b.slug);
    const enqueue = useSaveQueue();

    const onStatus = useCallback((state: SaveState, message?: string) => setSave({ state, message }), []);

    const check = (k: Key, v: any): string | null => {
        if (k === 'name' && !String(v ?? '').trim()) return 'A brand needs a name.';
        if (k === 'tagline' && v && String(v).length > 120) return 'Keep the tagline under 120 characters.';
        if (k === 'founded_year' && v != null && !/^\d{4}$/.test(String(v))) return 'A four-digit year.';
        if (k === 'brand_color' && v && !/^#[0-9a-fA-F]{6}$/.test(String(v))) return 'A hex colour like #ff6600.';
        return null;
    };

    /** Save one field after any save still running. */
    const set = (k: Key) => (v: any) => {
        const e = check(k, v);
        if (e) { setErrors(p => ({ ...p, [k]: e })); onStatus('error', `Not saved: ${e}`); return; }
        setErrors(p => ({ ...p, [k]: undefined }));
        setData(p => ({ ...p, [k]: v }));
        onStatus('saving');
        enqueue(async () => {
            const res = await updateManufacturer(b.id, { [k]: v } as any);
            if (!res.success) { onStatus('error', `Not saved: ${res.message}`); return; }
            onStatus('saved');
            if (k === 'name') router.refresh();
        });
    };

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
    const toggleChecked = async () => {
        setBusy(true);
        const res: any = await setChecked('brand', b.id, !checkedAt);
        setBusy(false);
        if (!res?.ok) onStatus('error', res?.message); else setCheckedAt(checkedAt ? null : (res.checked_at ?? new Date().toISOString()));
    };
    const remove = async () => {
        if (!window.confirm(`Delete the brand "${b.name}"? This cannot be undone.`)) return;
        const res = await deleteManufacturer(b.id);
        if (res.success) router.push('/admin/fabricators');
        else onStatus('error', res.message || 'Could not delete');
    };

    const count = (keys: Key[]) => ({ filled: keys.filter(k => filled(data[k])).length, total: keys.length });
    const sec = (id: string) => ({ id: `b-${id}`, narrow: focus, open: !!open[id], onToggle: () => setOpen(p => ({ ...p, [id]: !p[id] })) });
    const of = (c: CatalogueRow) => numbers?.bySlug[c.slug] ?? NO_NUMBERS;
    const live = consoles.filter(c => c.status === 'published').sort((x, y) => of(y).v30 - of(x).v30 || x.name.localeCompare(y.name));
    const published = live.length;
    const sum = (k: 'v30' | 'clicks') => live.reduce((a, c) => a + of(c)[k], 0);
    const max = Math.max(1, ...live.map(c => of(c).v30));
    const counted = !!numbers?.freshness?.syncedAt;
    const missing = [...(filled(data.image_url) ? [] : ['Logo']), ...(filled(data.description) ? [] : ['Description']), ...(filled(data.country) ? [] : ['Country'])];
    const colour = /^#[0-9a-fA-F]{6}$/.test(String(data.brand_color || '')) ? data.brand_color : null;

    return (
        <div className="px-4 md:px-8 pt-6 min-h-full flex flex-col">
            <div className={`flex-1 w-full ${focus ? '' : 'max-w-[1400px]'}`}>
                {!focus && (
                    <nav className="mb-3 text-ds-caption text-fg-muted flex gap-1.5" aria-label="Breadcrumb">
                        <Link href="/admin" className="hover:text-fg">Hub</Link><span>/</span>
                        <Link href="/admin/fabricators" className="hover:text-fg">Brands</Link><span>/</span>
                        <span className="text-fg-secondary truncate">{b.name}</span>
                    </nav>
                )}
                <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
                    <div className="flex items-center gap-5 min-w-0">
                        {!focus && <BrandMark name={data.name || b.name} logo={data.image_url} size={60} />}
                        <div className="min-w-0">
                            <h1 className={`font-pixel leading-tight ${focus ? 'text-[16px]' : 'text-[20px] md:text-[24px]'}`}>
                                {data.name || b.name}<span className="ds-cursor text-page">_</span>
                            </h1>
                            <p className="mt-3 flex flex-wrap items-center gap-2 text-ds-label font-normal text-fg-secondary">
                                <span>{consoles.length} console{consoles.length === 1 ? '' : 's'}, {published} live</span>
                                {published === 0 && <span className="text-status-warning">No public page until a console is published</span>}
                                <span className="text-fg-muted">·</span>
                                <button type="button" role="checkbox" aria-checked={!!checkedAt} disabled={busy} onClick={toggleChecked}
                                    title="Tick once you have checked this brand's details yourself"
                                    className={`inline-flex items-center gap-2 h-6 px-2 border ${checkedAt ? 'border-status-success text-status-success' : 'border-line-strong text-fg-secondary hover:text-fg hover:border-fg-muted'}`}>
                                    <span className={`w-3.5 h-3.5 border flex items-center justify-center ${checkedAt ? 'bg-status-success border-status-success' : 'border-fg-muted'}`}>
                                        {checkedAt && <Check size={11} strokeWidth={3} className="text-surface-page" />}
                                    </span>
                                    {checkedAt ? `Checked by hand · ${new Date(checkedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/Bucharest' })}` : 'Checked by hand'}
                                </button>
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" className={buttonClass('outline')} onClick={() => setFocus(!focus)}>{focus ? 'Exit focus' : 'Focus'}</button>
                        {published > 0 && <a className={buttonClass('outline')} href={`/fabricators/${b.slug}`} target="_blank" rel="noreferrer">View live ↗</a>}
                    </div>
                </header>

                {!focus && (
                    <div className="mb-5">
                        <StatRow>
                            <StatTile label="Live consoles" value={num(published)} sub={`Of ${num(consoles.length)} in the catalogue`} />
                            <StatTile label="Visitors, 30 days" value={counted ? num(sum('v30')) : '–'} sub={counted ? 'All its console pages' : 'No visitor numbers yet'} />
                            <StatTile label="Buy clicks" value={num(sum('clicks'))} sub="Since 1 December" />
                            <StatTile label="Missing" value={missing.length} tone={missing.length ? 'warning' : 'success'} sub={missing.length ? missing.join(', ') : 'Nothing'} />
                        </StatRow>
                    </div>
                )}

                <div className={focus ? '' : 'grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px] items-start'}>
                    <div className="min-w-0">
                        <Section title="Basics" {...sec('basics')} {...count(['name', 'country', 'founded_year', 'website', 'brand_color'])}>
                            <TextInput label="Brand name" value={data.name} onCommit={set('name')} error={errors.name} />
                            <Field label="Page address" error={errors.slug} hint={errors.slug ? undefined : 'Not saved on its own: changing it moves the page.'}>
                                <div className="flex gap-2">
                                    <div className="flex flex-1 min-w-0 h-10 bg-surface-raised border border-line focus-within:border-fg-secondary">
                                        <span className="flex items-center pl-3 font-mono text-ds-label text-fg-muted">/fabricators/</span>
                                        <input type="search" {...noAutofill} aria-label="Page address" value={slugDraft}
                                            onChange={(e) => { setSlugDraft(e.target.value.toLowerCase()); setErrors(p => ({ ...p, slug: undefined })); }}
                                            className="flex-1 min-w-0 bg-transparent pr-3 font-mono text-ds-body text-fg focus:outline-none" />
                                    </div>
                                    {slugDraft !== b.slug && (
                                        <button type="button" onClick={saveSlug} className="h-10 px-4 border border-fg-muted text-ds-label text-fg hover:bg-fg hover:text-surface-page">Change</button>
                                    )}
                                </div>
                            </Field>
                            <TextInput label="Country" value={data.country} onCommit={set('country')} placeholder="e.g. China" />
                            <NumberInput label="Founded" value={data.founded_year} onCommit={set('founded_year')} integer placeholder="YYYY" error={errors.founded_year} />
                            <TextInput label="Website" type="url" value={data.website} onCommit={set('website')} placeholder="https://" />
                            <Field label="Brand colour" error={errors.brand_color}>
                                <div className="flex gap-2">
                                    <span className="relative w-10 h-10 shrink-0 border border-line-strong" style={{ backgroundColor: colour || 'transparent' }}>
                                        <input type="color" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" aria-label="Pick a colour"
                                            value={colour || '#000000'} onChange={(e) => set('brand_color')(e.target.value)} />
                                    </span>
                                    <input type="search" {...noAutofill} aria-label="Brand colour as hex" placeholder="#RRGGBB"
                                        key={data.brand_color ?? ''} defaultValue={data.brand_color ?? ''}
                                        onBlur={(e) => { const v = e.target.value.trim() || null; if (v !== data.brand_color) set('brand_color')(v); }}
                                        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                                        className="h-10 flex-1 min-w-0 bg-surface-raised border border-line px-3 font-mono text-ds-body text-fg placeholder:text-fg-muted hover:border-line-strong focus:outline-none focus:border-fg-secondary" />
                                </div>
                            </Field>
                        </Section>

                        <Section title="Logo" {...sec('logo')} {...count(['image_url'])}>
                            <ImageField label="Logo" value={data.image_url} onCommit={set('image_url')} aspect="aspect-[3/2]"
                                hint="Shown on the brand page and brand cards." />
                        </Section>

                        <Section title="About the brand" {...sec('words')} {...count(['tagline', 'description', 'who_its_for', 'known_for', 'key_franchises'])}>
                            <TextInput label="Tagline" value={data.tagline} onCommit={set('tagline')} wide error={errors.tagline}
                                hint="One short line under the brand name, up to 120 characters." />
                            <TextArea label="Description" value={data.description} onCommit={set('description')} rows={6} />
                            <TextArea label="Who it is for" value={data.who_its_for} onCommit={set('who_its_for')} rows={3} />
                            <TextArea label="Known for" wide={false} rows={4} placeholder="One per line"
                                value={Array.isArray(data.known_for) ? data.known_for.join('\n') : ''} onCommit={(v) => set('known_for')(toLines(v))} />
                            <TextInput label="Key product lines" value={data.key_franchises} onCommit={set('key_franchises')}
                                placeholder="e.g. RG35XX, RG Cube" hint="Comma separated." />
                        </Section>

                        <Section title={`Consoles (${consoles.length})`} {...sec('consoles')}>
                            <div className="col-span-full">
                                {consoles.length === 0 ? (
                                    <p className="text-ds-label font-normal text-fg-muted">No consoles yet.</p>
                                ) : (
                                    <ul className="divide-y divide-line border border-line">
                                        {consoles.slice(0, limit).map(c => (
                                            <li key={c.id}>
                                                <Link href={`/admin/consoles/${c.slug}`} className="flex items-center gap-3 px-3 h-11 hover:bg-surface-raised">
                                                    <span className="text-ds-body text-fg truncate">{c.name}</span>
                                                    {c.checkedAt && <span className="text-status-success" aria-label="Checked">✓</span>}
                                                    {!c.hasPhoto && <span className="text-ds-caption text-status-warning">No photo</span>}
                                                    <span className="ml-auto"><StatusChip status={c.status} /></span>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <ShowMore shown={Math.min(limit, consoles.length)} total={consoles.length} onMore={() => setLimit(l => l + 10)} onAll={() => setLimit(Infinity)} />
                            </div>
                        </Section>

                        {!focus && published > 0 && (
                            <Panel title="Its live consoles" action="Most visited first" className="mt-5" flush>
                                <TableBox minWidth={560}>
                                    <thead><tr><Th>Console</Th><Th right className="w-28">30 days</Th><Th right>Buy clicks</Th><Th right>Needs</Th></tr></thead>
                                    <tbody>
                                        {live.slice(0, liveLimit).map(c => {
                                            const state = doneState(c), n = of(c);
                                            return (
                                                <tr key={c.id} className={ROW}>
                                                    <td className={TD}>
                                                        <Link href={`/admin/consoles/${c.slug}`} className="flex items-center gap-3 text-ds-body text-fg hover:text-page-2"><Thumb src={c.image} size={36} /> {c.name}</Link>
                                                    </td>
                                                    <td className={`${TDN} text-fg`}>{n.v30 ? num(n.v30) : '·'}<Meter share={(n.v30 / max) * 100} className="h-1 mt-1.5" /></td>
                                                    <td className={`${TDN} text-fg-secondary`}>{n.clicks ? num(n.clicks) : '·'}</td>
                                                    <td className={`${TD} text-right ${state === 'done' ? 'text-status-success' : state === 'check' ? 'text-fg-secondary' : 'text-status-warning'}`}>{doneWords(c)}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </TableBox>
                                {live.length > 10 && <MoreRows shown={liveLimit} total={live.length} onMore={() => setLiveLimit(l => l + 25)} />}
                            </Panel>
                        )}

                        {consoles.length === 0 && (
                            <div className="mt-6 flex flex-wrap items-center gap-3">
                                <button type="button" onClick={remove}
                                    className="h-10 px-4 border border-status-error text-status-error text-ds-label hover:bg-status-error hover:text-surface-page">
                                    Delete this brand
                                </button>
                                <span className="text-ds-caption text-fg-muted">Only brands with no consoles can be deleted.</span>
                            </div>
                        )}
                    </div>
                    {!focus && (
                        <aside aria-label="About this brand">
                            <WhatsLeft ticks={[
                                { label: 'Logo', done: filled(data.image_url) },
                                { label: 'Description', done: filled(data.description) },
                                { label: 'Country', done: filled(data.country), note: data.country ?? undefined },
                                { label: 'Year founded', done: filled(data.founded_year), note: data.founded_year ? String(data.founded_year) : undefined },
                                { label: 'Checked by hand', done: !!checkedAt, note: checkedAt ? undefined : 'Your turn' },
                            ]} />
                        </aside>
                    )}
                </div>
            </div>

            <div className="sticky bottom-0 z-10 -mx-4 md:-mx-8 mt-8 px-4 md:px-8 h-14 flex items-center gap-3 bg-surface-page border-t border-line">
                <SaveStatus state={save.state} message={save.message} />
                <span className="ml-auto flex gap-2 shrink-0">
                    <button type="button" className={buttonClass('main')} onClick={checkAndNext} disabled={busy || save.state === 'saving'}>
                        {busy ? 'Working…' : 'Mark as checked, next →'}
                    </button>
                </span>
            </div>
        </div>
    );
}
