'use client';

import { useState, useTransition } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import type { ConsoleDetails, ConsoleVariant } from '../../lib/types';
import { setVariantAsin, addConsoleVendorLink, setLinkApproval, type LinkReviewRow } from '../../app/actions/commerce';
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

export default function ConsoleCommerceSection({ console: c, initialLinks }: { console: ConsoleDetails; initialLinks: LinkReviewRow[] }) {
    const variants = (c.variants ?? []) as ConsoleVariant[];
    const [links, setLinks] = useState<LinkReviewRow[]>(initialLinks);
    const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
    const [pending, startTransition] = useTransition();
    const [url, setUrl] = useState('');
    const [label, setLabel] = useState('');

    const discontinued = (c as any).release_status === 'discontinued';
    const hasBuyPath = links.some(l => l.approved && l.kind === 'vendor') || variants.some(v => Boolean((v as any).amazon_asin));

    const addLink = () => startTransition(async () => {
        const res = await addConsoleVendorLink(c.id, url.trim(), label.trim());
        if (!res.success) { setNote({ ok: false, text: res.message ?? 'Could not add the link' }); return; }
        if (res.link) setLinks(p => [...p, res.link!]);
        setUrl(''); setLabel('');
        setNote({ ok: true, text: 'Link added. It shows on the site.' });
    });
    const toggle = (l: LinkReviewRow) => startTransition(async () => {
        const res = await setLinkApproval(l.id, !l.approved);
        if (!res.success) { setNote({ ok: false, text: res.message ?? 'Could not change it' }); return; }
        setLinks(p => p.map(x => x.id === l.id ? { ...x, approved: !l.approved, url: res.url ?? x.url } : x));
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
                    {variants.map(v => <AsinRow key={v.id} variant={v} query={[(c.manufacturer as any)?.name, c.name, v.variant_name].filter(Boolean).join(' ')}
                        onNote={(ok, text) => setNote({ ok, text })} />)}
                </div>
            )}

            <Group title="Shop and review links" />
            <div className="flex flex-wrap gap-2">
                <input type="search" {...noAutofill} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://shop.example/product" spellCheck={false}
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
                                {rows.map(l => (
                                <li key={l.id} className="flex items-center gap-3 px-3 h-12">
                                    <a href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}
                                        className="flex-1 min-w-0 truncate text-ds-label font-normal text-fg-secondary hover:text-fg">
                                        {l.label || l.domain}{l.label && <span className="text-fg-muted"> · {l.domain}</span>}
                                    </a>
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

/** One variant's ASIN. Saves when you leave the box, on its own, so one slip cannot lose the others. */
function AsinRow({ variant, query, onNote }: { variant: ConsoleVariant; query: string; onNote: (ok: boolean, text: string) => void }) {
    const initial = ((variant as any).amazon_asin as string) ?? '';
    const [value, setValue] = useState(initial);
    const [saved, setSaved] = useState(initial);
    const [busy, setBusy] = useState(false);

    const commit = async () => {
        const next = value.trim().toUpperCase();
        if (next === saved) return;
        if (next && !/^[A-Z0-9]{10}$/.test(next)) { onNote(false, 'An Amazon ID is 10 letters and numbers, like B0CXYZ1234.'); return; }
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
            <input type="search" {...noAutofill} value={value} onChange={e => setValue(e.target.value.toUpperCase())}
                onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                placeholder="B0XXXXXXXX" spellCheck={false} maxLength={10} aria-label={`Amazon ID for ${variant.variant_name}`}
                className={`${input} w-40 font-mono ${busy ? 'opacity-60' : ''}`} />
        </div>
    );
}
