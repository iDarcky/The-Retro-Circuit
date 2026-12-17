'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FC, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from 'react';
import Image from 'next/image';
import Link from './HoverPrefetchLink';
import { useRouter } from 'next/navigation';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import { useSearch } from './SearchContext';
import { logEvent, setVia } from '../../lib/analytics/events';
import { runSearch, displayName, playsUpTo, SYSTEM_LABELS, type SearchResults, type PairHit } from '../../lib/search/engine';
import { GRADE_LABELS, type SearchBrand, type SearchConsole, type SearchGuide, type SearchIndex, type SystemKey } from '../../lib/search/types';

/* The site search (remade 2026-12-05, from the approved mockup).
 *
 * Opening it fetches /search-index.json once (a static file); everything after that runs
 * in the browser, so typing never waits on the server. Desktop: a panel over the page
 * with a preview of the highlighted handheld. Phone: full screen.
 * Keys: arrows move, Enter opens, Tab compares the highlighted handheld in VS Mode,
 * Esc closes. Ctrl K or / opens it from anywhere. */

let indexPromise: Promise<SearchIndex> | null = null;
function loadIndex(): Promise<SearchIndex> {
    if (!indexPromise) {
        indexPromise = fetch('/search-index.json')
            .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
            .catch((e) => { indexPromise = null; throw e; });
    }
    return indexPromise;
}

const RECENT_KEY = 'trc-search-recent';
const readRecent = (): string[] => {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter((x: unknown) => typeof x === 'string').slice(0, 5); } catch { return []; }
};

const JUMPS = [
    { name: 'Consoles', sub: 'All handhelds', href: '/consoles', color: 'bg-[#22d3ee]' },
    { name: 'Fabricators', sub: 'Brands', href: '/fabricators', color: 'bg-[#34d399]' },
    { name: 'VS Mode', sub: 'Compare two', href: '/arena', color: 'bg-[#3b82f6]' },
    { name: 'News & Guides', sub: 'Best of lists', href: '/news', color: 'bg-[#fb923c]' },
    { name: 'Find my handheld', sub: '1-minute quiz', href: '/finder', color: 'bg-[#8b5cf6]', wide: true },
];
const TRIES = ['ps2 under 200', 'clamshell', 'thor vs odin 3', 'snapdragon 865', 'game boy style'];

type Tab = 'all' | 'consoles' | 'brands' | 'pairs' | 'guides';
type Item = { id: string; href: string; c?: SearchConsole; b?: SearchBrand; p?: PairHit; g?: SearchGuide };

const compareHref = (slug: string) => `/arena/${slug}-vs-select`;
const gradeClass = (g: number) => (g >= 3 ? 'text-status-success' : g === 2 ? 'text-fg' : g === 1 ? 'text-status-warning' : 'text-status-error');
const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg';

function Thumb({ c, size }: { c: { image: string | null; name: string }; size: 'sm' | 'lg' }) {
    const box = size === 'sm' ? 'w-11 h-11' : 'w-full h-[120px]';
    return (
        <span className={`relative ${box} shrink-0 bg-surface-raised border border-line flex items-center justify-center overflow-hidden`}>
            {c.image
                ? <Image src={c.image} alt="" fill sizes={size === 'sm' ? '44px' : '340px'} className={`object-contain ${size === 'sm' ? 'p-1' : 'p-4'}`} />
                : <span className="font-pixel text-ds-caption text-fg-muted">{c.name.slice(0, 1)}</span>}
        </span>
    );
}

const GlobalSearch: FC = () => {
    const { isOpen, closeSearch } = useSearch();
    const router = useRouter();
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const [query, setQuery] = useState('');
    const [index, setIndex] = useState<SearchIndex | null>(null);
    const [failed, setFailed] = useState(false);
    const [tab, setTab] = useState<Tab>('all');
    const [sel, setSel] = useState(0);
    const [recent, setRecent] = useState<string[]>([]);
    const [wide, setWide] = useState(true);

    // Opening and closing reset the box (set while rendering, not in an effect).
    const [seenOpen, setSeenOpen] = useState(isOpen);
    if (isOpen !== seenOpen) {
        setSeenOpen(isOpen);
        if (!isOpen) { setQuery(''); setTab('all'); }
        else { setSel(0); setFailed(false); }
    }

    useEffect(() => {
        if (!isOpen) return;
        // Browser-only values (saved searches, screen width), read when the box opens.
        // eslint-disable-next-line react-hooks/set-state-in-effect -- reads localStorage / matchMedia
        setRecent(readRecent());
        setWide(window.matchMedia('(min-width: 768px)').matches);
        setTimeout(() => inputRef.current?.focus(), 30);
        loadIndex().then(setIndex).catch((e) => { console.error('[search] index failed', e); setFailed(true); });
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, [isOpen]);

    const [seenQuery, setSeenQuery] = useState(query);
    if (query !== seenQuery) { setSeenQuery(query); setSel(0); setTab('all'); }
    const [seenTab, setSeenTab] = useState(tab);
    if (tab !== seenTab) { setSeenTab(tab); setSel(0); }

    const q = query.trim();
    const res: SearchResults | null = useMemo(() => (index && q ? runSearch(index, q) : null), [index, q]);
    const popular = useMemo(
        () => (index?.consoles ?? []).filter((c) => c.popular !== undefined).sort((a, b) => a.popular! - b.popular!).slice(0, 4),
        [index],
    );
    const filterMode = !!res && res.filters.length > 0;

    // What each tab shows. "All" shows a few of each kind.
    const view = useMemo(() => {
        if (!res) return null;
        const all = tab === 'all';
        const cut = <T,>(xs: T[], n: number) => (all ? xs.slice(0, n) : xs);
        return {
            consoles: tab === 'all' || tab === 'consoles' ? cut(res.consoles, filterMode ? 8 : 6) : [],
            brands: tab === 'all' || tab === 'brands' ? cut(res.brands, 3) : [],
            pairs: tab === 'all' || tab === 'pairs' ? cut(res.pairs, 2) : [],
            guides: tab === 'all' || tab === 'guides' ? cut(res.guides, 3) : [],
        };
    }, [res, tab, filterMode]);

    const items: Item[] = useMemo(() => {
        if (!q) {
            return [
                ...JUMPS.map((j) => ({ id: `j-${j.href}`, href: j.href })),
                ...popular.map((c) => ({ id: `c-${c.slug}`, href: `/consoles/${c.slug}`, c })),
            ];
        }
        if (!view) return [];
        const pairs = view.pairs.map((p) => ({ id: `p-${p.href}`, href: p.href, p }));
        return [
            ...(res?.versus ? pairs : []),
            ...view.consoles.map((h) => ({ id: `c-${h.c.slug}`, href: `/consoles/${h.c.slug}`, c: h.c })),
            ...view.brands.map((b) => ({ id: `b-${b.slug}`, href: `/fabricators/${b.slug}`, b })),
            ...(res?.versus ? [] : pairs),
            ...view.guides.map((g) => ({ id: `g-${g.href}`, href: g.href, g })),
        ];
    }, [q, view, popular, res]);

    // Logging (owner, 2026-12-06): one "search" event per open search with the last words
    // typed, how many results they got and where the person went (or nowhere). Searches that
    // find nothing are also saved on their own once typing pauses, so a retyped query can't hide them.
    const resultCount = res ? res.consoles.length + res.brands.length + res.pairs.length + res.guides.length : null;
    const logged = useRef({ q: '', resultCount: null as number | null, to: null as string | null, none: new Set<string>(), wasOpen: false });
    useEffect(() => { logged.current.q = q; logged.current.resultCount = resultCount; }, [q, resultCount]);
    useEffect(() => {
        if (resultCount !== 0 || q.length < 2) return;
        const key = q.toLowerCase();
        if (logged.current.none.has(key)) return;
        const t = setTimeout(() => { logged.current.none.add(key); logEvent('search_none', { q: key }); }, 1500);
        return () => clearTimeout(t);
    }, [q, resultCount]);
    useEffect(() => {
        const l = logged.current;
        if (isOpen) { l.wasOpen = true; l.to = null; l.q = ''; l.resultCount = null; l.none = new Set(); return; }
        if (!l.wasOpen) return;
        l.wasOpen = false;
        if (l.q.length >= 2) logEvent('search', { q: l.q.toLowerCase(), results: l.resultCount, to: l.to });
        if (l.to) setVia('search');
    }, [isOpen]);
    const onPanelClick = (e: ReactMouseEvent) => {
        const a = (e.target as Element).closest?.('a[href]');
        if (!a) return;
        logged.current.to = a.getAttribute('href');
        // Any link in the panel leaves search, so close it. Without this, result rows only
        // saved the query and the overlay stayed on top of the new page. A modified click
        // (new tab) or a link that opens elsewhere keeps search open.
        const newTab = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || a.getAttribute('target') === '_blank';
        if (!newTab) closeSearch();
    };

    const selected = items[Math.min(sel, items.length - 1)];
    // The right-hand preview follows the highlighted row, whatever kind it is.
    const shown = q ? (selected ?? items[0]) : undefined;
    const preview = shown?.c;
    const brandConsoles = useMemo(
        () => (shown?.b && index ? index.consoles.filter((c) => c.brandSlug === shown.b!.slug).sort((x, y) => (x.popular ?? 99) - (y.popular ?? 99) || (y.price ?? 0) - (x.price ?? 0)) : []),
        [shown, index],
    );

    useEffect(() => {
        if (!selected) return;
        listRef.current?.querySelector(`[data-id="${CSS.escape(selected.id)}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [selected]);

    const remember = useCallback(() => {
        if (!q) return;
        const next = [q, ...readRecent().filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 5);
        try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* private mode */ }
    }, [q]);

    const go = useCallback((href: string) => { logged.current.to = href; remember(); closeSearch(); router.push(href); }, [remember, closeSearch, router]);

    const removeRecent = (r: string) => {
        const next = readRecent().filter((x) => x !== r);
        try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
        setRecent(next);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, items.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
        else if (e.key === 'Enter') { if (selected) { e.preventDefault(); go(selected.href); } }
        else if (e.key === 'Tab' && !e.shiftKey && q && selected?.c) { e.preventDefault(); go(compareHref(selected.c.slug)); }
    };

    if (!isOpen) return null;

    const counts: { key: Tab; label: string; n: number }[] = res ? [
        { key: 'all', label: 'All', n: res.consoles.length + res.brands.length + res.pairs.length + res.guides.length },
        { key: 'consoles', label: 'Handhelds', n: res.consoles.length },
        { key: 'brands', label: 'Brands', n: res.brands.length },
        { key: 'pairs', label: 'Comparisons', n: res.pairs.length },
        { key: 'guides', label: 'Guides', n: res.guides.length },
    ].filter((t) => t.key === 'all' || t.n > 0) as { key: Tab; label: string; n: number }[] : [];
    const total = counts[0]?.n ?? 0;
    const showPreview = !!q && !!shown && total > 0;

    const rowClass = (id: string) =>
        `w-full text-left flex items-center gap-3.5 px-4 md:px-5 py-2 border-l-2 transition-colors duration-100 ${focus} ${
            selected?.id === id ? 'bg-surface-raised border-fg' : 'border-transparent hover:bg-surface-raised'
        }`;
    const hover = (id: string) => () => { const i = items.findIndex((x) => x.id === id); if (i >= 0) setSel(i); };
    const label = 'font-mono text-ds-caption text-fg-muted';
    const more = (t: Tab, shown: number, n: number) =>
        tab === 'all' && n > shown ? (
            <button type="button" onClick={() => setTab(t)} className={`font-mono text-ds-caption text-fg-secondary hover:text-fg ${focus}`}>Show all {n}</button>
        ) : null;
    const section = (title: string, t: Tab, shown: number, n: number) => (
        <div className="flex items-center justify-between px-4 md:px-5 pt-4 pb-1.5">
            <span className={label}>{title}</span>
            {more(t, shown, n)}
        </div>
    );

    const consoleMeta = (c: SearchConsole, sys?: SystemKey) => {
        if (sys && c.emu[sys] !== undefined) {
            const g = c.emu[sys]!;
            return <>{SYSTEM_LABELS[sys]} <span className={gradeClass(g)}>{GRADE_LABELS[g]}</span></>;
        }
        return [c.chips[0], c.screen ? `${c.screen}"` : null].filter(Boolean).join(' · ') || c.brand;
    };

    const aside = 'hidden lg:flex w-[380px] shrink-0 p-5 flex-col gap-3.5 self-start sticky top-0';
    const mainBtn = `h-11 flex items-center justify-center bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label transition-colors ${focus}`;

    const pairsBlock = view && res && view.pairs.length > 0 ? (
                                        
                                        <>
                                            {section('Comparisons', 'pairs', view.pairs.length, res.pairs.length)}
                                            {view.pairs.map((p) => {
                                                const id = `p-${p.href}`;
                                                return (
                                                    <Link key={id} href={p.href} id={`ss-${id}`} data-id={id} role="option" aria-selected={selected?.id === id}
                                                        onClick={remember} onMouseEnter={hover(id)} className={`${rowClass(id)} !py-2.5 text-ds-body text-fg-secondary`}>
                                                        <span className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                                                            <span className="flex items-center gap-2"><span className="w-2 h-2 bg-[#3b82f6]" aria-hidden="true" />{displayName(p.a)}</span>
                                                            <span className="font-mono text-ds-caption text-fg-muted">vs</span>
                                                            <span className="flex items-center gap-2"><span className="w-2 h-2 bg-[#ef4444]" aria-hidden="true" />{displayName(p.b)}</span>
                                                        </span>
                                                    </Link>
                                                );
                                            })}
                                        </>
    ) : null;

    return (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex justify-center md:items-start md:pt-[88px] md:px-4" onClick={closeSearch}>
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Search"
                onClick={(e) => e.stopPropagation()}
                onClickCapture={onPanelClick}
                // Frosted like the phone nav bar (owner, 2026-12-05). One width, typing or not.
                className="w-full h-[100dvh] md:h-auto md:max-h-[calc(100dvh-120px)] md:max-w-[960px] flex flex-col bg-[rgba(10,10,12,0.85)] md:bg-[rgba(17,17,20,0.78)] backdrop-blur-xl md:border md:border-line-strong"
            >
                {/* Input */}
                <div className="flex items-center gap-2 pl-4 pr-3 py-2.5 md:p-0 md:pl-5 md:pr-4 md:h-16 border-b border-line shrink-0">
                    <div className="flex-1 min-w-0 flex items-center gap-2.5 md:gap-3.5 h-11 md:h-full px-3 md:px-0 bg-[rgba(17,17,20,0.6)] md:bg-transparent border border-line-strong md:border-0">
                        <Search size={18} strokeWidth={1.5} aria-hidden="true" className={`shrink-0 text-fg ${!index && !failed ? 'motion-safe:animate-pulse' : ''}`} />
                        <input
                            ref={inputRef}
                            type="search"
                            role="combobox"
                            aria-expanded={items.length > 0}
                            aria-controls="site-search-results"
                            aria-activedescendant={selected ? `ss-${selected.id}` : undefined}
                            aria-label="Search handhelds, brands, chips, systems and guides"
                            autoComplete="off"
                            spellCheck={false}
                            data-form-type="other"
                            data-lpignore="true"
                            data-1p-ignore=""
                            className="flex-1 min-w-0 h-full bg-transparent border-none outline-none text-ds-body md:text-ds-body-lg text-fg placeholder:text-fg-muted [&::-webkit-search-cancel-button]:hidden"
                            placeholder={wide ? 'Search handhelds, brands, chips, systems, guides' : 'Search handhelds, brands…'}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={onKeyDown}
                        />
                        {res?.readAs && <span className="hidden md:inline shrink-0 font-mono text-ds-caption text-fg-muted">read as “{res.readAs}”</span>}
                        {query && (
                            <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label="Clear search" className={`md:hidden shrink-0 text-fg-muted hover:text-fg ${focus}`}>
                                <X size={16} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <button type="button" onClick={closeSearch} className={`md:hidden h-11 px-2 font-mono text-ds-label text-fg-secondary hover:text-fg ${focus}`}>Cancel</button>
                    <button type="button" onClick={closeSearch} className={`hidden md:block shrink-0 px-2 py-1 border border-line font-mono text-ds-caption text-fg-secondary hover:text-fg hover:border-fg-muted transition-colors ${focus}`}>Esc</button>
                </div>

                {/* Filters and tabs stay put above the scrolling list */}
                {q && res && total > 0 && view && (
                    <div className="shrink-0">
                        {res.readAs && <p className="md:hidden px-4 pt-3 font-mono text-ds-caption text-fg-muted">Read as “{res.readAs}”</p>}

                        {filterMode && (
                            <div className="mx-4 md:mx-5 mt-3 md:mt-4 p-3 bg-surface-card md:bg-surface-raised border border-line">
                                <div className={label}>Showing handhelds that</div>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {res.filters.map((f) => (
                                        <span key={f.key} className="h-8 px-2.5 flex items-center font-mono text-ds-caption text-fg border border-fg-muted">{f.label}</span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {counts.length > 2 && (
                            <div role="tablist" aria-label="Result types" className="no-scrollbar flex gap-1 px-2 md:px-3 mt-2 border-b border-line overflow-x-auto">
                                {counts.map((t) => (
                                    <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => { setTab(t.key); inputRef.current?.focus(); }}
                                        className={`-mb-px h-10 px-2.5 shrink-0 border-b-2 font-mono text-ds-caption transition-colors ${tab === t.key ? 'border-fg text-fg' : 'border-transparent text-fg-secondary hover:text-fg'} ${focus}`}>
                                        {t.label} <span className="text-fg-muted">{t.n}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                    </div>
                )}
                <div ref={listRef} id="site-search-results" role="listbox" aria-label="Search results" className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    {failed && <p className="px-5 py-8 text-center font-mono text-ds-caption text-status-error">Search is not working right now. Try again in a moment.</p>}

                    {/* Before typing */}
                    {!q && !failed && (
                        <div className="pb-5">
                            <div className="px-4 md:px-5 pt-4 md:pt-5">
                                <div className={`${label} mb-2.5`}>Jump to</div>
                                <div className="grid grid-cols-2 md:grid-cols-5 pl-px pt-px">
                                    {JUMPS.map((j) => {
                                        const id = `j-${j.href}`;
                                        const on = selected?.id === id;
                                        return (
                                            <Link key={j.href} href={j.href} id={`ss-${id}`} data-id={id} role="option" aria-selected={on}
                                                onClick={() => closeSearch()} onMouseEnter={hover(id)}
                                                className={`-ml-px -mt-px border border-line h-12 md:h-auto px-3 md:py-3.5 flex md:flex-col items-center md:items-start gap-2.5 transition-colors ${on ? 'bg-surface-raised' : 'hover:bg-surface-raised'} ${j.wide ? 'col-span-2 md:col-span-1' : ''} ${focus}`}>
                                                <span className={`w-2 h-2 md:w-2.5 md:h-2.5 shrink-0 ${j.color}`} aria-hidden="true" />
                                                <span className="text-ds-label md:text-ds-body text-fg">{j.name}</span>
                                                <span className="hidden md:block font-mono text-ds-caption text-fg-muted">{j.sub}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>

                            {popular.length > 0 && (
                                <div className="px-4 md:px-5 pt-5">
                                    <div className={`${label} mb-1 md:mb-2.5`}>Popular handhelds</div>
                                    <div className="md:grid md:grid-cols-4 md:pl-px md:pt-px">
                                        {popular.map((c) => {
                                            const id = `c-${c.slug}`;
                                            const on = selected?.id === id;
                                            return (
                                                <Link key={c.slug} href={`/consoles/${c.slug}`} id={`ss-${id}`} data-id={id} role="option" aria-selected={on}
                                                    onClick={() => closeSearch()} onMouseEnter={hover(id)}
                                                    className={`flex md:flex-col items-center md:items-stretch gap-3 md:gap-2.5 h-14 md:h-auto md:p-3 border-b md:border md:-ml-px md:-mt-px border-line transition-colors ${on ? 'md:bg-surface-raised' : 'md:hover:bg-surface-raised'} ${focus}`}>
                                                    <span className="md:hidden"><Thumb c={c} size="sm" /></span>
                                                    <span className="hidden md:flex relative h-16 bg-surface-raised items-center justify-center overflow-hidden">
                                                        {c.image ? <Image src={c.image} alt="" fill sizes="160px" className="object-contain p-1.5" /> : null}
                                                    </span>
                                                    <span className="flex-1 md:flex-none min-w-0 text-ds-body text-fg truncate">{displayName(c)}</span>
                                                    {c.price && <span className="font-mono text-ds-caption text-fg-secondary">{c.configs > 1 ? 'From ' : ''}${c.price}</span>}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="px-4 md:px-5 pt-5 grid md:grid-cols-2 gap-5 md:gap-6">
                                <div>
                                    <div className={`${label} mb-2.5`}>Try typing</div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {TRIES.map((t) => (
                                            <button key={t} type="button" onClick={() => { setQuery(t); inputRef.current?.focus(); }}
                                                className={`h-9 md:h-8 px-2.5 font-mono text-ds-caption text-fg-secondary border border-line hover:border-fg-muted hover:text-fg transition-colors ${focus}`}>
                                                {t}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                {recent.length > 0 && (
                                    <div>
                                        <div className={`${label} mb-1`}>Your recent searches</div>
                                        {recent.map((r) => (
                                            <div key={r} className="flex items-center gap-2.5 text-ds-body text-fg-secondary">
                                                <Clock size={14} strokeWidth={1.5} className="text-fg-muted shrink-0" aria-hidden="true" />
                                                <button type="button" onClick={() => { setQuery(r); inputRef.current?.focus(); }} className={`flex-1 text-left h-11 md:h-8 hover:text-fg truncate ${focus}`}>{r}</button>
                                                <button type="button" onClick={() => removeRecent(r)} aria-label={`Remove ${r} from recent searches`} className={`w-11 h-11 md:w-8 md:h-8 flex items-center justify-center text-fg-muted hover:text-fg ${focus}`}>
                                                    <X size={14} strokeWidth={1.5} aria-hidden="true" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Typing */}
                    {q && !failed && !index && <p className="px-5 py-8 text-center font-mono text-ds-caption text-fg-muted">Loading…</p>}
                    {q && res && total === 0 && (
                        <div className="px-5 py-10 text-center">
                            <p className="text-ds-body text-fg-secondary">Nothing matches “{q}”.</p>
                            <p className="mt-1 font-mono text-ds-caption text-fg-muted">Try a brand, a chip, or something like “ps2 under 200”.</p>
                        </div>
                    )}

                    {q && res && total > 0 && view && (
                        <>
                            <div className="flex">
                                <div className={`flex-1 min-w-0 pb-3 ${showPreview ? 'lg:border-r lg:border-line' : ''}`}>
                                    {res.versus && pairsBlock}
                                    {view.consoles.length > 0 && (
                                        <>
                                            {section('Handhelds', 'consoles', view.consoles.length, res.consoles.length)}
                                            {view.consoles.map(({ c }) => {
                                                const id = `c-${c.slug}`;
                                                return (
                                                    <Link key={id} href={`/consoles/${c.slug}`} id={`ss-${id}`} data-id={id} role="option" aria-selected={selected?.id === id}
                                                        onClick={remember} onMouseEnter={hover(id)} className={rowClass(id)}>
                                                        <Thumb c={c} size="sm" />
                                                        <span className="flex-1 min-w-0">
                                                            <span className={`block text-ds-body truncate ${selected?.id === id ? 'text-fg' : 'text-fg-secondary'}`}>{displayName(c)}</span>
                                                            <span className="block mt-0.5 font-mono text-ds-caption text-fg-muted truncate">{consoleMeta(c, res.system)}</span>
                                                        </span>
                                                        {c.price && <span className="font-mono text-ds-caption text-fg-secondary">{c.configs > 1 ? 'From ' : ''}${c.price}</span>}
                                                    </Link>
                                                );
                                            })}
                                        </>
                                    )}

                                    {view.brands.length > 0 && (
                                        <>
                                            {section(view.brands.length > 1 ? 'Brands' : 'Brand', 'brands', view.brands.length, res.brands.length)}
                                            {view.brands.map((b) => {
                                                const id = `b-${b.slug}`;
                                                return (
                                                    <Link key={id} href={`/fabricators/${b.slug}`} id={`ss-${id}`} data-id={id} role="option" aria-selected={selected?.id === id}
                                                        onClick={remember} onMouseEnter={hover(id)} className={rowClass(id)}>
                                                        <span className="relative w-11 h-11 shrink-0 bg-surface-raised border border-line flex items-center justify-center overflow-hidden">
                                                            {b.image ? <Image src={b.image} alt="" fill sizes="44px" className="object-contain p-1.5" />
                                                                : <span className="font-pixel text-ds-caption text-[#34d399]">{b.name.slice(0, 1)}</span>}
                                                        </span>
                                                        <span className="flex-1 min-w-0">
                                                            <span className="block text-ds-body text-fg-secondary truncate">{b.name}</span>
                                                            <span className="block mt-0.5 font-mono text-ds-caption text-fg-muted">{b.count} handheld{b.count === 1 ? '' : 's'}</span>
                                                        </span>
                                                    </Link>
                                                );
                                            })}
                                        </>
                                    )}

                                    {!res.versus && pairsBlock}
                                    {view.guides.length > 0 && (
                                        <>
                                            {section('Guides', 'guides', view.guides.length, res.guides.length)}
                                            {view.guides.map((g) => {
                                                const id = `g-${g.href}`;
                                                return (
                                                    <Link key={id} href={g.href} id={`ss-${id}`} data-id={id} role="option" aria-selected={selected?.id === id}
                                                        onClick={remember} onMouseEnter={hover(id)} className={`${rowClass(id)} !py-2.5 text-ds-body text-fg-secondary`}>
                                                        <span className={`w-2 h-2 shrink-0 ${g.kind === 'best' ? 'bg-[#facc15]' : 'bg-[#fb923c]'}`} aria-hidden="true" />
                                                        <span className="flex-1 min-w-0 truncate">{g.title}</span>
                                                        <ArrowRight size={14} strokeWidth={1.5} className="shrink-0 text-fg-muted" aria-hidden="true" />
                                                    </Link>
                                                );
                                            })}
                                        </>
                                    )}
                                </div>

                                {/* Preview of the highlighted row (wide screens) */}
                                {showPreview && preview && (
                                    <aside aria-label={`${displayName(preview)} at a glance`} className={aside}>
                                        <Thumb c={preview} size="lg" />
                                        <div>
                                            <div className="font-mono text-ds-caption text-fg-muted">{[preview.brand, preview.shape?.toLowerCase()].filter(Boolean).join(' · ')}</div>
                                            <div className="mt-1 text-ds-heading text-fg">{displayName(preview)}</div>
                                            <div className="mt-1 font-mono text-ds-caption text-fg-secondary">
                                                {[preview.price ? `From $${preview.price}` : null, preview.configs > 1 ? `${preview.configs} configurations` : null].filter(Boolean).join(' · ')}
                                            </div>
                                        </div>
                                        <dl className="grid grid-cols-2 pl-px pt-px">
                                            {[
                                                // A system the search asked about comes first, with its grade.
                                                res.system && preview.emu[res.system] !== undefined
                                                    ? { k: SYSTEM_LABELS[res.system], v: GRADE_LABELS[preview.emu[res.system]!], g: preview.emu[res.system]! } : null,
                                                playsUpTo(preview) ? { k: 'Plays well up to', v: playsUpTo(preview)! } : null,
                                                preview.chips[0] ? { k: 'Chip', v: preview.chips[0] } : null,
                                                preview.screen ? { k: 'Screen', v: `${preview.screen} inch` } : null,
                                                preview.os ? { k: 'Software', v: preview.os } : null,
                                            ].filter(Boolean).slice(0, 4).map((x) => (
                                                <div key={x!.k} className="-ml-px -mt-px border border-line px-3 py-2.5">
                                                    <dt className="font-mono text-ds-caption text-fg-muted">{x!.k}</dt>
                                                    <dd className={`mt-0.5 text-ds-body truncate ${'g' in x! ? gradeClass((x as any).g) : 'text-fg'}`}>{x!.v}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                        <div className="flex gap-2">
                                            <Link href={`/consoles/${preview.slug}`} onClick={remember} className={`flex-1 h-11 flex items-center justify-center bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label transition-colors ${focus}`}>
                                                Open page
                                            </Link>
                                            <Link href={compareHref(preview.slug)} onClick={remember} className={`flex-1 h-11 flex items-center justify-center border border-fg-muted text-fg hover:bg-fg hover:text-surface-page font-mono text-ds-label transition-colors ${focus}`}>
                                                Compare in VS
                                            </Link>
                                        </div>
                                    </aside>
                                )}

                                {showPreview && shown?.b && (() => {
                                    const b = shown.b!;
                                    const prices = brandConsoles.map((c) => c.price).filter((x): x is number => !!x);
                                    const lo = prices.length ? Math.min(...prices) : null;
                                    const hi = prices.length ? Math.max(...prices) : null;
                                    return (
                                        <aside aria-label={`${b.name} at a glance`} className={aside}>
                                            <span className="relative w-full h-[120px] bg-surface-raised border border-line flex items-center justify-center overflow-hidden">
                                                {b.image ? <Image src={b.image} alt="" fill sizes="340px" className="object-contain p-6" />
                                                    : <span className="font-pixel text-ds-title text-[#34d399]">{b.name.slice(0, 1)}</span>}
                                            </span>
                                            <div>
                                                <div className="font-mono text-ds-caption text-fg-muted">Brand</div>
                                                <div className="mt-1 text-ds-heading text-fg">{b.name}</div>
                                                <div className="mt-1 font-mono text-ds-caption text-fg-secondary">
                                                    {[`${b.count} handheld${b.count === 1 ? '' : 's'}`, lo === null ? null : lo === hi ? `$${lo}` : `$${lo} to $${hi}`].filter(Boolean).join(' · ')}
                                                </div>
                                            </div>
                                            <div className="border border-line">
                                                {brandConsoles.slice(0, 3).map((c) => (
                                                    <Link key={c.slug} href={`/consoles/${c.slug}`} onClick={remember} className={`flex items-center gap-3 px-3 py-2 border-b border-line last:border-b-0 hover:bg-surface-raised transition-colors ${focus}`}>
                                                        <Thumb c={c} size="sm" />
                                                        <span className="flex-1 min-w-0 text-ds-body text-fg-secondary truncate">{c.name}</span>
                                                        {c.price && <span className="font-mono text-ds-caption text-fg-muted">{c.configs > 1 ? 'From ' : ''}${c.price}</span>}
                                                    </Link>
                                                ))}
                                            </div>
                                            <Link href={`/fabricators/${b.slug}`} onClick={remember} className={mainBtn}>Open brand page</Link>
                                        </aside>
                                    );
                                })()}

                                {showPreview && shown?.p && (
                                    <aside aria-label="Comparison at a glance" className={aside}>
                                        <div className="grid grid-cols-2 pl-px pt-px">
                                            {[{ c: shown.p.a, line: 'bg-[#3b82f6]' }, { c: shown.p.b, line: 'bg-[#ef4444]' }].map(({ c, line }) => (
                                                <div key={c.slug} className="-ml-px -mt-px border border-line">
                                                    <div className={`h-0.5 ${line}`} aria-hidden="true" />
                                                    <div className="p-3 flex flex-col gap-2">
                                                        <span className="relative h-20 bg-surface-raised flex items-center justify-center overflow-hidden">
                                                            {c.image ? <Image src={c.image} alt="" fill sizes="160px" className="object-contain p-1.5" /> : <span className="font-pixel text-ds-caption text-fg-muted">{c.name.slice(0, 1)}</span>}
                                                        </span>
                                                        <span className="text-ds-body text-fg leading-tight">{displayName(c)}</span>
                                                        <span className="font-mono text-ds-caption text-fg-secondary">{c.price ? `From $${c.price}` : 'Price unknown'}</span>
                                                        {playsUpTo(c) && <span className="font-mono text-ds-caption text-fg-muted">Plays up to <span className="text-fg-secondary">{playsUpTo(c)}</span></span>}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <Link href={shown.p.href} onClick={remember} className={mainBtn}>Open comparison</Link>
                                    </aside>
                                )}

                                {showPreview && shown?.g && (
                                    <aside aria-label={`${shown.g.title} at a glance`} className={aside}>
                                        <span className="relative w-full h-[120px] bg-surface-raised border border-line flex items-center justify-center overflow-hidden">
                                            {shown.g.image ? <Image src={shown.g.image} alt="" fill sizes="340px" className="object-contain p-4" />
                                                : <span className="font-pixel text-ds-caption text-[#facc15]">Best of</span>}
                                        </span>
                                        <div>
                                            <div className="font-mono text-ds-caption text-fg-muted">{shown.g.kind === 'best' ? 'Best of list' : 'Article'}</div>
                                            <div className="mt-1 text-ds-heading text-fg leading-snug">{shown.g.title}</div>
                                            {shown.g.blurb && <p className="mt-2 text-ds-body text-fg-secondary line-clamp-4">{shown.g.blurb}</p>}
                                        </div>
                                        <Link href={shown.g.href} onClick={remember} className={mainBtn}>{shown.g.kind === 'best' ? 'Open the list' : 'Read the article'}</Link>
                                    </aside>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Key hints (keyboards only) */}
                <div className="hidden md:flex shrink-0 h-10 items-center gap-4 px-5 border-t border-line font-mono text-ds-caption text-fg-muted">
                    <span><span className="text-fg-secondary">↑ ↓</span> move</span>
                    <span><span className="text-fg-secondary">↵</span> open</span>
                    {q && <span><span className="text-fg-secondary">Tab</span> compare in VS</span>}
                    <span className="flex-1" />
                    <span><span className="text-fg-secondary">Ctrl K</span> or <span className="text-fg-secondary">/</span> opens search anywhere</span>
                </div>
            </div>
        </div>
    );
};

export default GlobalSearch;
