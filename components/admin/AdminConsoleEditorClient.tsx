'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ConsoleDetails, Manufacturer, ConsoleVariant } from '@/lib/types';
import { deleteConsoleVariant } from '@/app/actions';
import { markCheckedAndNext } from '@/app/actions/admin-hub';
import { setChecked } from '@/app/actions/checked';
import { VariantForm } from '@/components/admin/VariantForm';
import ConsoleDetailsEditor from './ConsoleDetailsEditor';
import { useAdminFocus } from './shell/AdminShell';
import { StatusChip } from './shell/ui';
import { SaveStatus, type SaveState } from './kit/layout';
import { buttonClass } from '../ds/Button';
import type { LinkReviewRow } from '../../app/actions/commerce';

type EditorClientProps = {
    initialConsole: ConsoleDetails;
    initialManufacturers: Manufacturer[];
    initialLinks: LinkReviewRow[];
    initialCheckedAt?: string | null;
};

/**
 * One console, two levels. "Console" is what every variant shares (name, brand, photo,
 * words, buy links); "Variant specs" is one configuration's hardware. The split mirrors
 * the database and the console page, and is the one thing the owner asked to keep.
 */
export default function AdminConsoleEditorClient({ initialConsole, initialManufacturers, initialLinks, initialCheckedAt }: EditorClientProps) {
    const router = useRouter();
    const params = useSearchParams();
    const { focus, setFocus } = useAdminFocus();
    const c = initialConsole;
    const variants = useMemo(() => (c.variants ?? []) as ConsoleVariant[], [c.variants]);

    const [level, setLevel] = useState<'console' | 'variant'>(params.get('v') ? 'variant' : 'console');
    const [variantId, setVariantId] = useState<string | 'new'>(
        () => params.get('v') || variants.find(v => v.is_default)?.id || variants[0]?.id || 'new');
    const [save, setSave] = useState<{ state: SaveState; message?: string }>({ state: 'idle' });
    const [checkedAt, setCheckedAt] = useState<string | null>(initialCheckedAt ?? null);
    const [busy, setBusy] = useState(false);

    const onStatus = useCallback((state: SaveState, message?: string) => setSave({ state, message }), []);

    // Keep the open variant in the address so a refresh or a shared link lands on it.
    useEffect(() => {
        const url = new URL(window.location.href);
        if (level === 'variant' && variantId !== 'new') url.searchParams.set('v', variantId);
        else url.searchParams.delete('v');
        window.history.replaceState(null, '', url.toString());
    }, [level, variantId]);

    // A variant that was deleted, or a stale ?v=, falls back to the first one.
    useEffect(() => {
        if (variantId !== 'new' && !variants.some(v => v.id === variantId)) setVariantId(variants[0]?.id || 'new');
    }, [variants, variantId]);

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
        setVariantId(variants.find(x => x.id !== v.id)?.id || 'new');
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
            <button type="button" onClick={() => setVariantId('new')} aria-pressed={variantId === 'new'}
                className={`h-9 px-3 border border-dashed text-ds-label font-normal ${variantId === 'new' ? 'border-fg text-fg' : 'border-line-strong text-fg-muted hover:text-fg'}`}>
                + Add variant
            </button>
            {current && variants.length > 1 && (
                <button type="button" onClick={() => removeVariant(current)} className="ml-auto text-ds-label font-normal text-fg-muted hover:text-status-error">
                    Delete this variant
                </button>
            )}
        </div>
    );

    return (
        <div className="px-4 md:px-8 pt-6 min-h-full flex flex-col">
            <div className={`flex-1 w-full ${focus ? '' : 'max-w-[1200px]'}`}>
                {!focus && (
                    <nav className="mb-3 text-ds-caption text-fg-muted flex gap-1.5" aria-label="Breadcrumb">
                        <Link href="/admin" className="hover:text-fg">Hub</Link><span>/</span>
                        <Link href="/admin/consoles" className="hover:text-fg">Consoles</Link><span>/</span>
                        <span className="text-fg-secondary truncate">{c.name}</span>
                    </nav>
                )}
                <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
                    <div className="min-w-0">
                        <h1 className={`font-pixel leading-tight ${focus ? 'text-[16px]' : 'text-[20px] md:text-[24px]'}`}>
                            {c.name}<span className="ds-cursor text-page">_</span>
                        </h1>
                        <p className="mt-3 flex flex-wrap items-center gap-2 text-ds-label font-normal text-fg-secondary">
                            <StatusChip status={c.status} />
                            {brand?.slug && <Link href={`/admin/fabricators/${brand.slug}`} className="hover:text-fg">{brand.name}</Link>}
                            <span className="text-fg-muted">·</span>
                            <span className={checkedAt ? 'text-status-success' : 'text-fg-muted'}>
                                {checkedAt ? `Checked ${new Date(checkedAt).toLocaleDateString()}` : 'Not checked yet'}
                            </span>
                            {checkedAt && <button type="button" onClick={uncheck} disabled={busy} className="text-fg-muted hover:text-fg underline-offset-2 hover:underline">Undo</button>}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" className={buttonClass('outline')} onClick={() => setFocus(!focus)} title="One narrow column, for working next to a maker's site. Esc leaves it.">
                            {focus ? 'Exit focus' : 'Focus'}
                        </button>
                        {c.status === 'published' && <a className={buttonClass('outline')} href={`/consoles/${c.slug}`} target="_blank" rel="noreferrer">View live ↗</a>}
                    </div>
                </header>

                {levelTabs}

                <div className={level === 'console' ? '' : 'hidden'}>
                    <ConsoleDetailsEditor
                        initialConsole={c}
                        manufacturers={initialManufacturers}
                        initialLinks={initialLinks}
                        onStatus={onStatus}
                        narrow={focus}
                    />
                </div>

                {level === 'variant' && (
                    <div>
                        {variantTabs}
                        {variantId === 'new' ? (
                            <VariantForm
                                key="new"
                                consoleList={[{ name: c.name, id: c.id }]}
                                preSelectedConsoleId={c.id}
                                initialData={null}
                                narrow={focus}
                                onStatus={onStatus}
                                onSuccess={(m) => onStatus('saved', m)}
                                onError={(m) => onStatus('error', m)}
                                onCreated={(id) => { if (id) setVariantId(id); router.refresh(); }}
                            />
                        ) : current ? (
                            <VariantForm
                                key={current.id}
                                consoleList={[{ name: c.name, id: c.id }]}
                                preSelectedConsoleId={c.id}
                                initialData={current}
                                autosave
                                narrow={focus}
                                onStatus={onStatus}
                                onSuccess={(m) => onStatus('saved', m)}
                                onError={(m) => onStatus('error', m)}
                            />
                        ) : null}
                    </div>
                )}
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
