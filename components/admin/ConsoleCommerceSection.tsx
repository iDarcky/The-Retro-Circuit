'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import type { ConsoleDetails, ConsoleVariant } from '../../lib/types';
import { setVariantAsin, setVariantAmazonCondition, addConsoleVendorLink, setLinkApproval, updateConsoleLink, deleteConsoleLink, type LinkReviewRow } from '../../app/actions/commerce';
import { amazonComSearchUrl } from '../../lib/affiliate';
import { Group } from './kit/layout';
import { noAutofill } from './kit/fields';

/**
 * The buy path for one console. An Amazon listing is per storage configuration, so the
 * ASIN sits on each variant; a shop or review page is usually one per device, so links
 * sit on the console. Only approved links show on the site.
 */

const input = 'h-10 min-w-0 bg-surface-raised border border-line px-3 text-ds-body text-fg placeholder:text-fg-muted hover:border-line-strong focus:outline-none focus:border-fg-secondary';
/** Links are listed in these groups so YouTube reviews are easy to find per console. */
const LINK_GROUPS: { title: string; match: (kind: string) => boolean }[] = [
    { title: 'Shops', match: k => k === 'vendor' },
    { title: 'YouTube reviews', match: k => k === 'video_review' || k === 'video' },
    { title: 'Written reviews', match: k => k === 'written_review' || k === 'review' },
];
const isOtherKind = (k: string) => !LINK_GROUPS.some(g => g.match(k));

export default function ConsoleCommerceSection({ console: c, initialLinks, onChanged }: { console: ConsoleDetails; initialLinks: LinkReviewRow[]; onChanged?: () => void }) {
    const variants = (c.variants ?? []) as ConsoleVariant[];
    const [links, setLinks] = useState<LinkReviewRow[]>(initialLinks);
    const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
    const [pending, startTransition] = useTransition();
    const [url, setUrl] = useState('');
    const [label, setLabel] = useState('');
    const [editing, setEditing] = useState<string | null>(null);

    // Every save here ends in new links or a note, so those two say when something changed.
    const first = useRef(true);
    useEffect(() => {
        if (first.current) { first.current = false; return; }
        if (note?.ok !== false) onChanged?.();
    }, [links, note, onChanged]);

    // Set by "Use for all variants", so the other rows show the ID they were just given.
    const [asinOverride, setAsinOverride] = useState<Record<string, string>>({});

    /** Give every other variant the same Amazon ID (one listing often covers all of them). */
    const applyAsinToAll = (fromId: string, asin: string) => startTransition(async () => {
        const others = variants.filter(v => v.id !== fromId);
        const failed: string[] = [];
        const done: Record<string, string> = {};
        for (const v of others) {
            const res = await setVariantAsin(v.id, asin);
            if (res.success) done[v.id] = asin; else failed.push(v.variant_name || 'Unnamed');
        }
        setAsinOverride(p => ({ ...p, ...done }));
        setNote(failed.length
            ? { ok: false, text: `Not saved for: ${failed.join(', ')}` }
            : { ok: true, text: `${asin} saved for all ${variants.length} variants` });
    });

    const discontinued = (c as any).release_status === 'discontinued';
    const hasBuyPath = links.some(l => l.approved && l.kind === 'vendor') || variants.some(v => Boolean((v as any).amazon_asin));

    const addLink = () => startTransition(async () => {
        const res = await addConsoleVendorLink(c.id, url.trim(), label.trim());
        if (!res.success) { setNote({ ok: false, text: res.message ?? 'Could not add the link' }); return; }
        if (res.link) setLinks(p => [...p, res.link!]);
        setUrl(''); setLabel('');
        setNote({ ok: true, text: res.link?.kind === 'video_review' ? 'YouTube review added with its channel and title. It shows on the site.' : 'Link added. It shows on the site.' });
    });
    const toggle = (l: LinkReviewRow) => startTransition(async () => {
        const res = await setLinkApproval(l.id, !l.approved);
        if (!res.success) { setNote({ ok: false, text: res.message ?? 'Could not change it' }); return; }
        setLinks(p => p.map(x => x.id === l.id ? { ...x, approved: !l.approved, url: res.url ?? x.url, label: res.label ?? x.label, title: res.title ?? x.title } : x));
    });
    const save = (l: LinkReviewRow, patch: Parameters<typeof updateConsoleLink>[1]) => startTransition(async () => {
        const res = await updateConsoleLink(l.id, patch);
        if (!res.success) { setNote({ ok: false, text: res.message ?? 'Could not save the link' }); return; }
        setLinks(p => p.map(x => x.id === l.id ? { ...x, ...res.link } : x));
        if (!patch.refetch) setEditing(null);
        setNote({ ok: true, text: 'Link saved.' });
    });
    const remove = (l: LinkReviewRow) => startTransition(async () => {
        const res = await deleteConsoleLink(l.id);
        if (!res.success) { setNote({ ok: false, text: res.message ?? 'Could not delete the link' }); return; }
        setLinks(p => p.filter(x => x.id !== l.id));
        setEditing(null);
        setNote({ ok: true, text: 'Link deleted.' });
    });

    return (
        <div className="col-span-full space-y-5">
            <p className="flex items-center gap-2 text-ds-label font-normal">
                <span className={`w-2 h-2 rounded-full ${hasBuyPath ? 'bg-status-success' : discontinued ? 'bg-fg-muted' : 'bg-status-warning'}`} aria-hidden="true" />
                <span className="text-fg">{hasBuyPath ? 'Has a buy path' : discontinued ? 'Discontinued, no buy path needed' : 'No buy path yet'}</span>
                <span className="text-fg-muted text-ds-caption">Paste plain product links. The site adds its own affiliate tag.</span>
            </p>
            {note && <p className={`text-ds-caption ${note.ok ? 'text-status-success' : 'text-status-error'}`}>{note.text}</p>}

            <Group title="Amazon ID, one per variant" />
            {variants.length === 0 ? (
                <p className="text-ds-caption text-fg-muted">Add a variant first. An Amazon listing belongs to one configuration.</p>
            ) : (
                <div className="border border-line divide-y divide-line">
                    {variants.map(v => <AsinRow key={`${v.id}:${asinOverride[v.id] ?? ''}`} variant={v}
                        override={asinOverride[v.id]}
                        query={[(c.manufacturer as any)?.name, c.name, v.variant_name].filter(Boolean).join(' ')}
                        onApplyAll={variants.length > 1 ? applyAsinToAll : undefined}
                        onNote={(ok, text) => setNote({ ok, text })} />)}
                </div>
            )}

            <Group title="Shop and review links" />
            <div className="flex flex-wrap gap-2">
                <input type="search" {...noAutofill} value={url} onChange={e => setUrl(e.target.value)} placeholder="Shop or YouTube link" spellCheck={false}
                    aria-label="Link" className={`${input} flex-1 basis-64 font-mono`} />
                <input type="search" {...noAutofill} value={label} onChange={e => setLabel(e.target.value)} placeholder="Label, optional"
                    aria-label="Label" className={`${input} w-48`} />
                <button type="button" onClick={addLink} disabled={pending || !url.trim()}
                    className="h-10 px-4 border border-fg-muted text-ds-label text-fg hover:bg-fg hover:text-surface-page disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-fg">
                    Add link
                </button>
            </div>
            {links.length === 0 ? (
                <p className="text-ds-caption text-fg-muted">No links on this console yet.</p>
            ) : (
                [...LINK_GROUPS, { title: 'Other links', match: isOtherKind }].map(g => {
                    const rows = links.filter(l => g.match(l.kind));
                    if (rows.length === 0) return null;
                    return (
                        <div key={g.title} className="space-y-2">
                            <p className="text-ds-label font-normal text-fg-secondary">{g.title} <span className="text-fg-muted">({rows.length})</span></p>
                            <ul className="border border-line divide-y divide-line">
                                {rows.map(l => editing === l.id ? (
                                <LinkEditor key={l.id} link={l} pending={pending} onSave={patch => save(l, patch)} onDelete={() => remove(l)} onCancel={() => setEditing(null)} />
                                ) : (
                                <li key={l.id} className="flex items-center gap-3 px-3 h-12">
                                    <a href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}
                                        className="flex-1 min-w-0 truncate text-ds-label font-normal text-fg-secondary hover:text-fg">
                                        {l.label || l.domain}{l.title && <span className="text-fg-muted"> · {l.title}</span>}{!l.title && l.label && <span className="text-fg-muted"> · {l.domain}</span>}
                                    </a>
                                    <button type="button" onClick={() => setEditing(l.id)} disabled={pending}
                                        className="shrink-0 text-ds-caption text-fg-secondary hover:text-fg disabled:opacity-40">Edit</button>
                                    {/aliexpress\./i.test(l.url) && (
                                        /^https:\/\/s\.click\.aliexpress\.com\//i.test(l.url)
                                            ? <span className="shrink-0 text-ds-caption text-status-success">Tagged</span>
                                            : <span className="shrink-0 text-ds-caption text-status-warning" title="Earns nothing. Turn it on to tag it, or paste a fresh product link.">Not tagged</span>
                                    )}
                                    <button type="button" role="switch" aria-checked={l.approved} onClick={() => toggle(l)} disabled={pending}
                                        className="shrink-0 flex items-center gap-2 text-ds-caption text-fg-secondary disabled:opacity-40">
                                        <span className={`relative w-8 h-4 border ${l.approved ? 'bg-violet-600 border-violet-600' : 'bg-surface-raised border-line-strong'}`}>
                                            <span className={`absolute top-0.5 w-2.5 h-2.5 bg-fg transition-[left] duration-150 ${l.approved ? 'left-[18px]' : 'left-0.5'}`} />
                                        </span>
                                        <span className="w-16 text-left">{l.approved ? 'On the site' : 'Hidden'}</span>
                                    </button>
                                </li>
                                ))}
                            </ul>
                        </div>
                    );
                })
            )}
        </div>
    );
}

const KINDS: { value: 'vendor' | 'video_review' | 'written_review'; label: string }[] = [
    { value: 'vendor', label: 'Shop' },
    { value: 'video_review', label: 'YouTube review' },
    { value: 'written_review', label: 'Written review' },
];

/** Edit one link in place: its name, title and type, or delete it. */
function LinkEditor({ link, pending, onSave, onDelete, onCancel }: {
    link: LinkReviewRow; pending: boolean;
    onSave: (patch: { label?: string | null; title?: string | null; kind?: 'vendor' | 'video_review' | 'written_review'; refetch?: boolean }) => void;
    onDelete: () => void; onCancel: () => void;
}) {
    const [label, setLabel] = useState(link.label ?? '');
    const [title, setTitle] = useState(link.title ?? '');
    const [kind, setKind] = useState<'vendor' | 'video_review' | 'written_review'>(
        (['vendor', 'video_review', 'written_review'] as const).find(k => k === link.kind) ?? 'vendor');
    const [sure, setSure] = useState(false);
    const isReview = kind !== 'vendor';
    const isYouTube = /^https?:\/\/([a-z]+\.)?(youtube\.com|youtu\.be)\//i.test(link.url);
    const btn = 'h-9 px-3 border text-ds-caption disabled:opacity-40';
    return (
        <li className="px-3 py-3 space-y-2 bg-surface-raised">
            <p className="truncate font-mono text-ds-caption text-fg-muted" title={link.url}>{link.url}</p>
            <div className="flex flex-wrap gap-2">
                <select value={kind} onChange={e => setKind(e.target.value as any)} aria-label="Type" className={`${input} w-44`}>
                    {KINDS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
                </select>
                <input type="search" {...noAutofill} value={label} onChange={e => setLabel(e.target.value)}
                    placeholder={isReview ? 'Channel or site name' : 'Shop name'} aria-label="Name" className={`${input} w-56`} />
                {isReview && (
                    <input type="search" {...noAutofill} value={title} onChange={e => setTitle(e.target.value)}
                        placeholder={kind === 'video_review' ? 'Video title' : 'Article title'} aria-label="Title" className={`${input} flex-1 basis-64`} />
                )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={pending} onClick={() => onSave({ label, title: isReview ? title : null, kind })}
                    className={`${btn} border-violet-600 bg-violet-600 text-white hover:bg-violet-500`}>Save</button>
                <button type="button" disabled={pending} onClick={onCancel} className={`${btn} border-fg-muted text-fg hover:bg-fg hover:text-surface-page`}>Cancel</button>
                {isYouTube && (
                    <button type="button" disabled={pending} onClick={() => onSave({ kind: 'video_review', refetch: true })}
                        className={`${btn} border-line-strong text-fg-secondary hover:text-fg`}>Fill from YouTube</button>
                )}
                <span className="flex-1" />
                {sure ? (
                    <>
                        <span className="text-ds-caption text-fg-secondary">Delete this link for good?</span>
                        <button type="button" disabled={pending} onClick={onDelete} className={`${btn} border-status-error text-status-error hover:bg-status-error hover:text-surface-page`}>Delete</button>
                        <button type="button" disabled={pending} onClick={() => setSure(false)} className={`${btn} border-fg-muted text-fg`}>Keep</button>
                    </>
                ) : (
                    <button type="button" disabled={pending} onClick={() => setSure(true)} className="text-ds-caption text-fg-muted hover:text-status-error">Delete</button>
                )}
            </div>
        </li>
    );
}

/** Pulls the Amazon ID (ASIN) out of whatever was pasted: a bare ID, or a full product
 * link such as amazon.com/Some-Name/dp/B0CXYZ1234?ref=... (any Amazon country). */
export function extractAsin(raw: string): string {
    const s = raw.trim();
    const fromLink = s.match(/\/(?:dp|gp\/product|gp\/aw\/d|product|exec\/obidos\/asin)\/([A-Za-z0-9]{10})(?=[/?#&]|$)/);
    if (fromLink) return fromLink[1].toUpperCase();
    const asinParam = s.match(/[?&]asin=([A-Za-z0-9]{10})(?=&|$)/i);
    if (asinParam) return asinParam[1].toUpperCase();
    return s.toUpperCase();
}

/** One variant's ASIN. Saves when you leave the box, on its own, so one slip cannot lose the others. */
function AsinRow({ variant, query, onNote, onApplyAll, override }: {
    variant: ConsoleVariant; query: string; onNote: (ok: boolean, text: string) => void;
    onApplyAll?: (fromId: string, asin: string) => void; override?: string;
}) {
    const initial = override ?? ((variant as any).amazon_asin as string) ?? '';
    const [value, setValue] = useState(initial);
    const [saved, setSaved] = useState(initial);
    const [busy, setBusy] = useState(false);
    const initialCondition = ((variant as any).amazon_condition as 'new' | 'renewed' | 'used') || 'new';
    const [condition, setCondition] = useState(initialCondition);

    const changeCondition = async (next: 'new' | 'renewed' | 'used') => {
        const prev = condition;
        setCondition(next);
        setBusy(true);
        const res = await setVariantAmazonCondition(variant.id, next);
        setBusy(false);
        if (!res.success) { setCondition(prev); onNote(false, res.message ?? 'Could not save the condition'); return; }
        onNote(true, next === 'new' ? `${variant.variant_name}: Amazon listing is new` : `${variant.variant_name}: shows as "Amazon (${next})"`);
    };

    const commit = async () => {
        const next = extractAsin(value);
        if (/^[A-Z0-9]{10}$/.test(next) && next !== value) setValue(next);
        if (next === saved) return;
        if (next && /AMZN\.|A\.CO\//.test(next)) { onNote(false, 'Short amzn.to links hide the ID. Open the link and paste the full address from the browser instead.'); return; }
        if (next && !/^[A-Z0-9]{10}$/.test(next)) { onNote(false, 'Paste an Amazon product link, or the 10-character ID like B0CXYZ1234.'); return; }
        setBusy(true);
        const res = await setVariantAsin(variant.id, next || null);
        setBusy(false);
        if (!res.success) { onNote(false, res.message ?? 'Could not save the Amazon ID'); return; }
        setSaved(next);
        onNote(true, `Amazon ID saved for ${variant.variant_name}`);
    };

    return (
        <div className="flex flex-wrap items-center gap-3 px-3 py-2">
            <span className="flex-1 min-w-[10rem] text-ds-label font-normal text-fg truncate">
                {variant.variant_name || 'Unnamed'}{variant.is_default && <span className="text-fg-muted"> · default</span>}
            </span>
            <a href={amazonComSearchUrl(query)} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-ds-caption text-fg-muted hover:text-fg">
                <Search size={12} /> Find on Amazon <ExternalLink size={11} />
            </a>
            <input type="search" {...noAutofill} value={value} onChange={e => { const v = e.target.value; const a = extractAsin(v); setValue(/^[A-Z0-9]{10}$/.test(a) ? a : v); }}
                onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                placeholder="Amazon link or B0XXXXXXXX" spellCheck={false} aria-label={`Amazon ID for ${variant.variant_name}`}
                className={`${input} w-56 font-mono ${busy ? 'opacity-60' : ''}`} />
            {/* Renewed / used listings (e.g. Amazon Renewed for a discontinued console) show
                as "Amazon (renewed)" on the site, so nobody expects a new unit. */}
            <select value={condition} onChange={e => changeCondition(e.target.value as 'new' | 'renewed' | 'used')} disabled={busy}
                aria-label={`Amazon listing condition for ${variant.variant_name}`} className={`${input} w-32 ${busy ? 'opacity-60' : ''}`}>
                <option value="new">New</option>
                <option value="renewed">Renewed</option>
                <option value="used">Used</option>
            </select>
            {onApplyAll && saved && saved === value && (
                <button type="button" onClick={() => onApplyAll(variant.id, saved)}
                    className="text-ds-caption text-fg-muted hover:text-fg underline-offset-2 hover:underline">
                    Use for all variants
                </button>
            )}
        </div>
    );
}
