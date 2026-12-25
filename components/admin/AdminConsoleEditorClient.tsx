'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from './shell/AdminLink';
import { Check } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ConsoleDetails, Manufacturer, ConsoleVariant } from '@/lib/types';
import { deleteConsoleVariant, addConsoleVariant } from '@/app/actions';
import { markCheckedAndNext } from '@/app/actions/admin-hub';
import { setChecked } from '@/app/actions/checked';
import VariantEditor from '@/components/admin/VariantEditor';
import { ConsoleVariantSchema, VariantInputProfileSchema } from '@/lib/types';
import ConsoleDetailsEditor from './ConsoleDetailsEditor';
import { useAdminFocus } from './shell/AdminShell';
import { StatusChip } from './shell/ui';
import { SaveStatus, type SaveState } from './kit/layout';
import { buttonClass } from '../ds/Button';
import type { LinkReviewRow } from '../../app/actions/commerce';
import { bumpPendingRefresh } from '../../lib/admin/pending-refresh';
import { fetchConsoleFacts } from '../../app/actions/admin-stats';
import { Thumb } from './kit/table';
import { ConsoleRail, ConsoleStrip, type Sidebar } from './editor/ConsoleNumbers';

type EditorClientProps = {
    initialConsole: ConsoleDetails;
    initialManufacturers: Manufacturer[];
    initialLinks: LinkReviewRow[];
    initialCheckedAt?: string | null;
    side: Sidebar;
};

/**
 * One console, two levels. "Console" is what every variant shares (name, brand, photo,
 * words, buy links); "Variant specs" is one configuration's hardware. The split mirrors
 * the database and the console page, and is the one thing the owner asked to keep.
 */
export default function AdminConsoleEditorClient({ initialConsole, initialManufacturers, initialLinks, initialCheckedAt, side }: EditorClientProps) {
    const router = useRouter();
    const params = useSearchParams();
    const { focus, setFocus } = useAdminFocus();
    const c = initialConsole;
    const variants = useMemo(() => (c.variants ?? []) as ConsoleVariant[], [c.variants]);

    const [level, setLevel] = useState<'console' | 'variant'>(params.get('v') ? 'variant' : 'console');
    const [variantId, setVariantId] = useState<string>(
        () => params.get('v') || variants.find(v => v.is_default)?.id || variants[0]?.id || '');
    const [save, setSave] = useState<{ state: SaveState; message?: string }>({ state: 'idle' });
    const [checkedAt, setCheckedAt] = useState<string | null>(initialCheckedAt ?? null);
    const [busy, setBusy] = useState(false);

    // "What's left" is asked for again a moment after each save, so it ticks off as you go.
    const [facts, setFacts] = useState(side.facts);
    const [seenSide, setSeenSide] = useState(side);
    if (side !== seenSide) { setSeenSide(side); setFacts(side.facts); }
    const factsTimer = useRef<number | undefined>(undefined);
    const recheck = useCallback(() => {
        window.clearTimeout(factsTimer.current);
        factsTimer.current = window.setTimeout(async () => {
            const f = await fetchConsoleFacts(c.id).catch(() => null);
            if (f) setFacts(f);
        }, 600);
    }, [c.id]);
    useEffect(() => () => window.clearTimeout(factsTimer.current), []);

    // A save on a live console updates its own page only; count it so "Refresh site" can
    // remind you that lists, Best and VS still show the old data. Publishing refreshes all.
    const isLive = c.status === 'published';
    const onStatus = useCallback((state: SaveState, message?: string) => {
        setSave({ state, message });
        if (state === 'saved') recheck();
        if (state === 'saved' && isLive && message !== 'Published' && !message?.startsWith('Checked')) bumpPendingRefresh();
    }, [isLive, recheck]);

    // Keep the open variant in the address so a refresh or a shared link lands on it.
    useEffect(() => {
        const url = new URL(window.location.href);
        if (level === 'variant' && variantId) url.searchParams.set('v', variantId);
        else url.searchParams.delete('v');
        window.history.replaceState(null, '', url.toString());
    }, [level, variantId]);

    // A variant that was deleted, or a stale ?v=, falls back to the first one.
    // (Set while rendering, React's pattern for state that follows props; no extra pass.)
    if (!variants.some(v => v.id === variantId)) {
        const fallback = variants.find(v => v.is_default)?.id || variants[0]?.id || '';
        if (fallback !== variantId) setVariantId(fallback);
    }

    // Warn before leaving with an unsaved change still waiting for its timer.
    useEffect(() => {
        const h = (e: BeforeUnloadEvent) => { if (save.state === 'dirty' || save.state === 'saving') e.preventDefault(); };
        window.addEventListener('beforeunload', h);
        return () => window.removeEventListener('beforeunload', h);
    }, [save.state]);

    const current = variants.find(v => v.id === variantId) || null;

    const checkAndNext = async () => {
        setBusy(true);
        const res = await markCheckedAndNext(c.id);
        setBusy(false);
        if (!res.ok) { onStatus('error', res.message); return; }
        setCheckedAt(new Date().toISOString());
        if (res.nextSlug && res.nextSlug !== c.slug) router.push(`/admin/consoles/${res.nextSlug}`);
        else onStatus('saved', 'Checked. Nothing left to check.');
    };
    const check = async () => {
        setBusy(true);
        const res: any = await setChecked('console', c.id, true);
        setBusy(false);
        if (!res?.ok) onStatus('error', res?.message);
        else setCheckedAt(res.checked_at ?? new Date().toISOString());
    };
    const uncheck = async () => {
        setBusy(true);
        const res: any = await setChecked('console', c.id, false);
        setBusy(false);
        if (!res?.ok) onStatus('error', res?.message);
        else setCheckedAt(null);
    };

    const removeVariant = async (v: ConsoleVariant) => {
        if (!window.confirm(`Delete "${v.variant_name || 'this variant'}"? Its specs and emulation grades go with it. This cannot be undone.`)) return;
        const res = await deleteConsoleVariant(v.id);
        if (!res.success) { onStatus('error', res.message || 'Could not delete'); return; }
        onStatus('saved', res.message);
        setVariantId(variants.find(x => x.id !== v.id)?.id || '');
        router.refresh();
    };

    /** A new variant: blank, or a copy of the open one (specs, input and emulation grades; name and slug left for you). */
    const addVariant = async (copyFrom: ConsoleVariant | null) => {
        setBusy(true);
        let payload: any = { console_id: c.id, variant_name: 'New variant', is_default: false };
        if (copyFrom) {
            let profile: any = (copyFrom as any).variant_input_profile;
            if (Array.isArray(profile)) profile = profile[0];
            const parsed = ConsoleVariantSchema.safeParse({ ...copyFrom, ...(profile || {}) });
            if (parsed.success) {
                const data: any = { ...parsed.data };
                const inputKeys = Object.keys(VariantInputProfileSchema.shape);
                const input: any = {};
                for (const k of inputKeys) { if (k in data) { input[k] = data[k] === '' ? null : data[k]; delete data[k]; } }
                input.input_confidence = input.input_confidence || 'unknown';
                delete data.id;
                const emu: any = (copyFrom as any).emulation_profile
                    ?? (Array.isArray((copyFrom as any).emulation_profiles) ? (copyFrom as any).emulation_profiles[0] : (copyFrom as any).emulation_profiles);
                payload = {
                    ...data, console_id: c.id, is_default: false, slug: null,
                    variant_name: `${copyFrom.variant_name || 'Variant'} copy`,
                    variant_input_profile: input,
                    ...(emu ? { emulation_profile: { ...emu, variant_id: undefined } } : {}),
                };
            }
        }
        const res = await addConsoleVariant(payload);
        setBusy(false);
        if (!res.success) { onStatus('error', res.message || 'Could not add the variant'); return; }
        onStatus('saved', copyFrom ? 'Copied. Rename it in Variant basics.' : 'Variant added. Name it in Variant basics.');
        if (res.id) setVariantId(res.id);
        router.refresh();
    };

    const brand: any = (c as any).manufacturer;
    const previewHref = `/admin/preview/consoles/${c.slug}`;

    const levelTabs = (
        <div className="flex border-b border-line mb-5" role="tablist" aria-label="Editing level">
            {([
                ['console', 'Console', 'shared by all variants'],
                ['variant', `Variant specs (${variants.length})`, 'one configuration'],
            ] as const).map(([id, label, sub]) => {
                const on = level === id;
                return (
                    <button key={id} type="button" role="tab" aria-selected={on} onClick={() => setLevel(id)}
                        className={`relative -mb-px h-12 px-4 flex items-baseline gap-2 text-left border-b-2 ${on ? 'border-page text-fg' : 'border-transparent text-fg-secondary hover:text-fg'}`}>
                        <span className="text-ds-body font-semibold">{label}</span>
                        <span className="hidden sm:inline text-ds-caption text-fg-muted">{sub}</span>
                    </button>
                );
            })}
        </div>
    );

    const variantTabs = (
        <div className="flex flex-wrap items-center gap-1.5 mb-4">
            {variants.map(v => {
                const on = v.id === variantId;
                return (
                    <button key={v.id} type="button" onClick={() => setVariantId(v.id)} aria-pressed={on}
                        className={`h-9 px-3 border text-ds-label font-normal ${on ? 'bg-fg text-surface-page border-fg' : 'border-line-strong text-fg-secondary hover:border-fg-muted'}`}>
                        {v.variant_name || 'Unnamed'}{v.is_default ? ' · default' : ''}
                    </button>
                );
            })}
            <button type="button" onClick={() => addVariant(null)} disabled={busy}
                className="h-9 px-3 border border-dashed border-line-strong text-ds-label font-normal text-fg-muted hover:text-fg hover:border-fg-muted">
                + Add variant
            </button>
            {current && (
                <button type="button" onClick={() => addVariant(current)} disabled={busy}
                    className="h-9 px-3 text-ds-label font-normal text-fg-muted hover:text-fg">
                    Duplicate this one
                </button>
            )}
            {current && variants.length > 1 && (
                <button type="button" onClick={() => removeVariant(current)} className="ml-auto text-ds-label font-normal text-fg-muted hover:text-status-error">
                    Delete this variant
                </button>
            )}
        </div>
    );

    return (
        <div className="px-4 md:px-8 pt-6 min-h-full flex flex-col">
            <div className={`flex-1 w-full ${focus ? '' : 'max-w-[1400px]'}`}>
                {!focus && (
                    <nav className="mb-3 text-ds-caption text-fg-muted flex gap-1.5" aria-label="Breadcrumb">
                        <Link href="/admin" className="hover:text-fg">Hub</Link><span>/</span>
                        <Link href="/admin/consoles" className="hover:text-fg">Consoles</Link><span>/</span>
                        <span className="text-fg-secondary truncate">{c.name}</span>
                    </nav>
                )}
                <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
                    <div className="flex items-center gap-5 min-w-0">
                        {!focus && <Thumb src={c.image_url} size={76} />}
                        <div className="min-w-0">
                            <h1 className={`font-pixel leading-tight ${focus ? 'text-[16px]' : 'text-[20px] md:text-[24px]'}`}>
                                {c.name}<span className="ds-cursor text-page">_</span>
                            </h1>
                            <p className="mt-3 flex flex-wrap items-center gap-2 text-ds-label font-normal text-fg-secondary">
                                <StatusChip status={c.status} />
                                {brand?.slug && <Link href={`/admin/fabricators/${brand.slug}`} className="hover:text-fg">{brand.name}</Link>}
                                <span className="text-fg-muted">·</span>
                                <button type="button" role="checkbox" aria-checked={!!checkedAt} disabled={busy}
                                    onClick={() => (checkedAt ? uncheck() : check())}
                                    title="Tick once you have checked this console's data yourself"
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
                        <button type="button" className={buttonClass('outline')} onClick={() => setFocus(!focus)} title="One narrow column, for working next to a maker's site. Esc leaves it.">
                            {focus ? 'Exit focus' : 'Focus'}
                        </button>
                        {c.status === 'published' && <a className={buttonClass('outline')} href={`/consoles/${c.slug}`} target="_blank" rel="noreferrer">View live ↗</a>}
                    </div>
                </header>

                {!focus && isLive && <ConsoleStrip side={side} slug={c.slug} />}

                <div className={focus ? '' : 'grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px] items-start'}>
                    <div className="min-w-0">
                        {levelTabs}

                        <div className={level === 'console' ? '' : 'hidden'}>
                            <ConsoleDetailsEditor
                                initialConsole={c}
                                manufacturers={initialManufacturers}
                                initialLinks={initialLinks}
                                onStatus={onStatus}
                                onLinksChanged={recheck}
                                narrow={focus}
                            />
                        </div>

                        {level === 'variant' && (
                            <div>
                                {variantTabs}
                                {current
                                    ? <VariantEditor key={current.id} variant={current} onStatus={onStatus} narrow={focus} />
                                    : <p className="text-ds-body text-fg-muted">No variant yet. Add one above.</p>}
                            </div>
                        )}
                    </div>
                    {!focus && <ConsoleRail side={{ ...side, facts }} slug={c.slug} live={isLive} checked={!!checkedAt} />}
                </div>
            </div>

            <div className="sticky bottom-0 z-10 -mx-4 md:-mx-8 mt-8 px-4 md:px-8 h-14 flex items-center gap-3 bg-surface-page border-t border-line">
                <SaveStatus state={save.state} message={save.message} />
                <span className="ml-auto flex gap-2 shrink-0">
                    <a className={buttonClass('outline')} href={previewHref} target="_blank" rel="noreferrer">Preview ↗</a>
                    <button type="button" className={buttonClass('main')} onClick={checkAndNext} disabled={busy || save.state === 'saving' || save.state === 'dirty'}>
                        {busy ? 'Working…' : 'Mark as checked, next →'}
                    </button>
                </span>
            </div>
        </div>
    );
}
