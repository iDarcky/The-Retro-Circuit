'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FC, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from 'react';
import Link from './HoverPrefetchLink';
import { useRouter } from 'next/navigation';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import { useSearch } from './SearchContext';
import { logEvent, setVia } from '../../lib/analytics/events';
import { runSearch, displayName, playsUpTo, SYSTEM_LABELS, type SearchResults, type PairHit } from '../../lib/search/engine';
import BrandLogo from '../fabricator/BrandLogo';
import Tile from '../look/Tile';
import { button, READ } from '../look/styles';
import { osLabel } from '../../lib/consoles/os-label';
import { money } from '../../lib/utils/money';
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

// Each one wears its section's colour, like on the homepage.
const JUMPS = [
    { name: 'Consoles', sub: 'All handhelds', href: '/consoles', tone: 'cyan' },
    { name: 'Fabricators', sub: 'Brands', href: '/fabricators', tone: 'mint' },
    { name: 'VS Mode', sub: 'Compare two', href: '/arena', tone: 'vs' },
    { name: 'News & Guides', sub: 'Best of lists', href: '/news', tone: 'peach' },
    { name: 'Find my handheld', sub: '1-minute quiz', href: '/finder', tone: 'violet', wide: true },
];
const TRIES = ['ps2 under 200', 'clamshell', 'thor vs odin 3', 'snapdragon 865', 'game boy style'];

type Tab = 'all' | 'consoles' | 'brands' | 'pairs' | 'guides';
type Item = { id: string; href: string; c?: SearchConsole; b?: SearchBrand; p?: PairHit; g?: SearchGuide };

const compareHref = (slug: string) => `/arena/${slug}-vs-select`;
const gradeClass = (g: number) => (g >= 3 ? 'text-status-success' : g === 2 ? 'text-fg' : g === 1 ? 'text-status-warning' : 'text-status-error');
const from = (c: SearchConsole) => (c.price ? `${c.configs > 1 ? 'From ' : ''}${money(c.price)}` : null);
const quiet = 'text-[16px] leading-[1.35] text-fg-secondary';

/** Small photo at the start of a row. */
const Thumb = ({ c }: { c: SearchConsole }) => <Tile src={c.image} kind={c.kind} sizes="56px" pad="p-1.5" className="w-14 h-14 shrink-0 [&>span]:text-[0px]" />;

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
        `w-full text-left flex items-center gap-4 px-5 md:px-6 min-h-[56px] py-2 border-l-4 transition-colors duration-100 ${
            selected?.id === id ? 'bg-surface-raised border-link' : 'border-transparent hover:bg-surface-raised'
        }`;
    const hover = (id: string) => () => { const i = items.findIndex((x) => x.id === id); if (i >= 0) setSel(i); };
    const heading = 'text-[17px] leading-[1.3] font-bold';
    const more = (t: Tab, shown: number, n: number) =>
        tab === 'all' && n > shown ? (
            <button type="button" onClick={() => setTab(t)} className="min-h-[44px] -my-2.5 text-[17px] text-link underline underline-offset-4 decoration-1 hover:text-fg">Show all {n}</button>
        ) : null;
    const section = (title: string, t: Tab, shown: number, n: number) => (
        <div className="flex items-center justify-between px-5 md:px-6 pt-5 pb-2">
            <span className={heading}>{title}</span>
            {more(t, shown, n)}
        </div>
    );

    const consoleMeta = (c: SearchConsole, sys?: SystemKey) => {
        if (sys && c.emu[sys] !== undefined) {
            const g = c.emu[sys]!;
            return <>{SYSTEM_LABELS[sys]} <span className={gradeClass(g)}>{GRADE_LABELS[g]}</span></>;
        }
        return [c.chips[0], c.screen ? `${c.screen}"` : null].filter(Boolean).join(', ') || c.brand;
    };

    const aside = 'hidden lg:flex w-[400px] shrink-0 p-6 flex-col gap-4 self-start sticky top-0';
    const asideTitle = 'text-[24px] leading-[1.2] font-extrabold tracking-[-0.01em]';

    const pairsBlock = view && res && view.pairs.length > 0 ? (
        <>
            {section('Comparisons', 'pairs', view.pairs.length, res.pairs.length)}
            {view.pairs.map((p) => {
                const id = `p-${p.href}`;
                return (
                    <Link key={id} href={p.href} id={`ss-${id}`} data-id={id} role="option" aria-selected={selected?.id === id}
                        onClick={remember} onMouseEnter={hover(id)} className={rowClass(id)}>
                        <span aria-hidden="true" className="shrink-0 flex">
                            <span className="w-7 h-9 bg-p1" /><span className="w-7 h-9 bg-p2" />
                        </span>
                        <span className="grow min-w-0 leading-[1.35]">
                            <span className="font-bold">{displayName(p.a)}</span> <span className="text-fg-secondary">vs</span> <span className="font-bold">{displayName(p.b)}</span>
                        </span>
                    </Link>
                );
            })}
        </>
    ) : null;

    return (
        <div data-look="page" data-tone="violet" className={`fixed inset-0 z-[100] bg-black/70 flex justify-center md:items-start md:pt-[88px] md:px-4 text-fg ${READ}`} onClick={closeSearch}>
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Search"
                onClick={(e) => e.stopPropagation()}
                onClickCapture={onPanelClick}
                // One width, typing or not.
                className="w-full h-[100dvh] md:h-auto md:max-h-[calc(100dvh-120px)] md:max-w-[1040px] flex flex-col bg-surface-page md:border-2 md:border-line-strong"
            >
                {/* Input */}
                <div className="flex items-center gap-2 pl-5 pr-3 py-2.5 md:p-0 md:pl-6 md:pr-5 md:h-[72px] border-b border-line shrink-0">
                    <div className="flex-1 min-w-0 flex items-center gap-3 md:gap-4 h-[52px] md:h-full px-4 md:px-0 border-2 border-line focus-within:border-link md:border-0">
                        <Search size={22} aria-hidden="true" className={`shrink-0 text-link ${!index && !failed ? 'motion-safe:animate-pulse' : ''}`} />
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
                            className="flex-1 min-w-0 h-full bg-transparent border-none !outline-none text-[18px] md:text-[22px] text-fg placeholder:text-fg-secondary [&::-webkit-search-cancel-button]:hidden"
                            placeholder={wide ? 'Search handhelds, brands, chips, systems, guides' : 'Search handhelds, brands…'}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={onKeyDown}
                        />
                        {res?.readAs && <span className={`hidden md:inline shrink-0 ${quiet}`}>read as “{res.readAs}”</span>}
                        {query && (
                            <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label="Clear search" className="md:hidden shrink-0 -mr-2.5 w-11 h-11 flex items-center justify-center text-fg-secondary hover:text-fg">
                                <X size={20} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <button type="button" onClick={closeSearch} className="md:hidden min-h-[44px] px-2 text-[17px] text-fg-secondary hover:text-fg">Cancel</button>
                    <button type="button" onClick={closeSearch} className="hidden md:block shrink-0 px-3 min-h-[40px] border-2 border-line text-[16px] text-fg-secondary hover:text-fg hover:border-fg-secondary transition-colors">Esc</button>
                </div>

                {/* Filters and tabs stay put above the scrolling list */}
                {q && res && total > 0 && view && (
                    <div className="shrink-0">
                        {res.readAs && <p className={`md:hidden px-5 pt-3 ${quiet}`}>Read as “{res.readAs}”</p>}

                        {filterMode && (
                            <div className="px-5 md:px-6 pt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                                <span className={quiet}>Showing handhelds that</span>
                                {res.filters.map((f) => (
                                    <span key={f.key} className="px-3 py-1 bg-band text-band-ink text-[17px] leading-[1.35] font-bold">{f.label}</span>
                                ))}
                            </div>
                        )}

                        {counts.length > 2 && (
                            <div role="tablist" aria-label="Result types" className="flex flex-wrap gap-x-6 px-5 md:px-6 mt-1.5 border-b border-line">
                                {counts.map((t) => (
                                    <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => { setTab(t.key); inputRef.current?.focus(); }}
                                        className={`-mb-px min-h-[44px] border-b-4 text-[17px] transition-colors ${tab === t.key ? 'border-link text-fg font-bold' : 'border-transparent text-fg-secondary hover:text-fg'}`}>
                                        {t.label} <span className="font-normal text-fg-secondary">{t.n}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                    </div>
                )}
                <div ref={listRef} id="site-search-results" role="listbox" aria-label="Search results" className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    {failed && <p className="px-5 py-10 text-center text-status-error">Search is not working right now. Try again in a moment.</p>}

                    {/* Before typing */}
                    {!q && !failed && (
                        <div className="pb-6">
                            <div className="px-5 md:px-6 pt-5 md:pt-6">
                                <div className={`${heading} mb-3`}>Jump to</div>
                                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                                    {JUMPS.map((j) => {
                                        const id = `j-${j.href}`;
                                        const on = selected?.id === id;
                                        return (
                                            <Link key={j.href} href={j.href} id={`ss-${id}`} data-id={id} data-tone={j.tone} role="option" aria-selected={on}
                                                onClick={() => closeSearch()} onMouseEnter={hover(id)}
                                                className={`flex flex-col justify-center min-h-[64px] md:min-h-[92px] px-3.5 py-2.5 text-band-ink border-[3px] ${on ? 'border-fg' : 'border-transparent'} ${j.tone === 'vs' ? 'bg-origin-border bg-[linear-gradient(105deg,var(--p1)_50%,var(--p2)_50%)]' : 'bg-band'} ${j.wide ? 'col-span-2 md:col-span-1' : ''}`}>
                                                <span className="text-[18px] leading-[1.2] font-extrabold">{j.name}</span>
                                                <span className="hidden md:block mt-1 text-[16px] leading-[1.3]">{j.sub}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>

                            {popular.length > 0 && (
                                <div className="px-5 md:px-6 pt-6">
                                    <div className={`${heading} mb-3`}>Popular handhelds</div>
                                    <div className="border-t border-line md:border-0 md:grid md:grid-cols-4 md:gap-2">
                                        {popular.map((c) => {
                                            const id = `c-${c.slug}`;
                                            const on = selected?.id === id;
                                            return (
                                                <Link key={c.slug} href={`/consoles/${c.slug}`} id={`ss-${id}`} data-id={id} role="option" aria-selected={on}
                                                    onClick={() => closeSearch()} onMouseEnter={hover(id)}
                                                    className={`flex md:flex-col items-center md:items-stretch gap-4 md:gap-0 py-2 md:py-0 border-b md:border-b-0 border-line transition-colors md:bg-surface-card ${on ? 'md:bg-surface-raised' : 'md:hover:bg-surface-raised'}`}>
                                                    <Tile src={c.image} kind={c.kind} sizes="230px" pad="p-1.5 md:p-3" className="w-14 h-14 md:w-full md:h-[110px] shrink-0" />
                                                    <span className="grow min-w-0 md:px-4 md:pt-3 font-bold leading-[1.3]">{displayName(c)}</span>
                                                    {c.price && <span className={`shrink-0 md:px-4 md:pt-0.5 md:pb-3.5 ${quiet}`}>{from(c)}</span>}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="px-5 md:px-6 pt-6 grid md:grid-cols-2 gap-6 md:gap-10">
                                <div>
                                    <div className={`${heading} mb-3`}>Try typing</div>
                                    <div className="flex flex-wrap gap-2">
                                        {TRIES.map((t) => (
                                            <button key={t} type="button" onClick={() => { setQuery(t); inputRef.current?.focus(); }} className="min-h-[44px] px-3.5 border-2 border-line text-[17px] text-fg-secondary hover:border-fg-secondary hover:text-fg transition-colors">{t}</button>
                                        ))}
                                    </div>
                                </div>
                                {recent.length > 0 && (
                                    <div>
                                        <div className={`${heading} mb-1`}>Your recent searches</div>
                                        {recent.map((r) => (
                                            <div key={r} className="flex items-center gap-3">
                                                <Clock size={18} className="text-fg-secondary shrink-0" aria-hidden="true" />
                                                <button type="button" onClick={() => { setQuery(r); inputRef.current?.focus(); }} className="grow min-w-0 min-h-[44px] text-left text-link hover:text-fg truncate">{r}</button>
                                                <button type="button" onClick={() => removeRecent(r)} aria-label={`Remove ${r} from recent searches`} className="w-11 h-11 shrink-0 flex items-center justify-center text-fg-secondary hover:text-fg">
                                                    <X size={18} aria-hidden="true" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Typing */}
                    {q && !failed && !index && <p className="px-5 py-10 text-center text-fg-secondary">Loading…</p>}
                    {q && res && total === 0 && (
                        <div className="px-5 py-12 text-center">
                            <p className="text-[20px] font-bold">Nothing matches “{q}”.</p>
                            <p className="mt-1 text-fg-secondary">Try a brand, a chip, or something like “ps2 under 200”.</p>
                        </div>
                    )}

                    {q && res && total > 0 && view && (
                        <div className="flex">
                            <div className={`flex-1 min-w-0 pb-4 ${showPreview ? 'lg:border-r lg:border-line' : ''}`}>
                                {res.versus && pairsBlock}
                                {view.consoles.length > 0 && (
                                    <>
                                        {section('Handhelds', 'consoles', view.consoles.length, res.consoles.length)}
                                        {view.consoles.map(({ c }) => {
                                            const id = `c-${c.slug}`;
                                            return (
                                                <Link key={id} href={`/consoles/${c.slug}`} id={`ss-${id}`} data-id={id} role="option" aria-selected={selected?.id === id}
                                                    onClick={remember} onMouseEnter={hover(id)} className={rowClass(id)}>
                                                    <Thumb c={c} />
                                                    <span className="flex-1 min-w-0">
                                                        <span className="block font-bold leading-[1.3]">{displayName(c)}</span>
                                                        <span className={`block ${quiet}`}>{consoleMeta(c, res.system)}</span>
                                                    </span>
                                                    {c.price && <span className="shrink-0 text-[17px]">{from(c)}</span>}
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
                                                    <span data-tone="mint" className="w-14 h-14 p-1.5 shrink-0 bg-band"><BrandLogo logo={b.image} name={b.name} sizes="56px" plain /></span>
                                                    <span className="flex-1 min-w-0">
                                                        <span className="block font-bold leading-[1.3]">{b.name}</span>
                                                        <span className={`block ${quiet}`}>{b.count} handheld{b.count === 1 ? '' : 's'}</span>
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
                                                    onClick={remember} onMouseEnter={hover(id)} className={rowClass(id)}>
                                                    <span className="flex-1 min-w-0 font-bold leading-[1.3]">{g.title}</span>
                                                    <ArrowRight size={20} className="shrink-0 text-fg-secondary" aria-hidden="true" />
                                                </Link>
                                            );
                                        })}
                                    </>
                                )}
                            </div>

                            {/* Preview of the highlighted row (wide screens) */}
                            {showPreview && preview && (
                                <aside aria-label={`${displayName(preview)} at a glance`} className={aside}>
                                    <Tile src={preview.image} kind={preview.kind} sizes="350px" pad="p-5" className="w-full h-[170px]" />
                                    <div>
                                        <div className={asideTitle}>{displayName(preview)}</div>
                                        <div className={`mt-1 ${quiet}`}>
                                            {[preview.price ? `From ${money(preview.price)}` : null, preview.configs > 1 ? `${preview.configs} versions` : null, preview.shape?.toLowerCase()].filter(Boolean).join(', ')}
                                        </div>
                                    </div>
                                    <dl className="grid grid-cols-2 border-t border-l border-line">
                                        {[
                                            // A system the search asked about comes first, with its grade.
                                            res.system && preview.emu[res.system] !== undefined
                                                ? { k: SYSTEM_LABELS[res.system], v: GRADE_LABELS[preview.emu[res.system]!], g: preview.emu[res.system]! } : null,
                                            playsUpTo(preview) ? { k: 'Plays well up to', v: playsUpTo(preview)! } : null,
                                            preview.chips[0] ? { k: 'Chip', v: preview.chips[0] } : null,
                                            preview.screen ? { k: 'Screen', v: `${preview.screen} inch` } : null,
                                            preview.os ? { k: 'Software', v: preview.os.split(' / ').map(osLabel).join(' / ') } : null,
                                        ].filter(Boolean).slice(0, 4).map((x) => (
                                            <div key={x!.k} className="border-r border-b border-line px-3.5 py-2.5">
                                                <dt className={quiet}>{x!.k}</dt>
                                                <dd className={`font-bold leading-[1.3] break-words ${'g' in x! ? gradeClass((x as any).g) : ''}`}>{x!.v}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                    <div className="flex flex-col gap-2.5">
                                        <Link href={`/consoles/${preview.slug}`} onClick={remember} className={button.main}>Open page</Link>
                                        <Link href={compareHref(preview.slug)} onClick={remember} className={button.line}>Compare in VS</Link>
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
                                        <span data-tone="mint" className="flex items-center justify-center w-full h-[130px] p-7 bg-band"><BrandLogo key={b.slug} logo={b.image} name={b.name} sizes="350px" /></span>
                                        <div>
                                            <div className={asideTitle}>{b.name}</div>
                                            <div className={`mt-1 ${quiet}`}>
                                                {[`${b.count} handheld${b.count === 1 ? '' : 's'}`, lo === null ? null : lo === hi ? money(lo) : `${money(lo)} to ${money(hi!)}`].filter(Boolean).join(', ')}
                                            </div>
                                        </div>
                                        <div className="border-t border-line">
                                            {brandConsoles.slice(0, 3).map((c) => (
                                                <Link key={c.slug} href={`/consoles/${c.slug}`} onClick={remember} className="flex items-center gap-3.5 py-2 border-b border-line hover:bg-surface-raised transition-colors">
                                                    <Thumb c={c} />
                                                    <span className="flex-1 min-w-0 font-bold leading-[1.3]">{c.name}</span>
                                                    {c.price && <span className="shrink-0 text-[17px]">{from(c)}</span>}
                                                </Link>
                                            ))}
                                        </div>
                                        <Link href={`/fabricators/${b.slug}`} onClick={remember} className={button.main}>Open brand page</Link>
                                    </aside>
                                );
                            })()}

                            {showPreview && shown?.p && (
                                <aside aria-label="Comparison at a glance" className={aside}>
                                    <div className="grid grid-cols-2">
                                        {[{ c: shown.p.a, half: '!bg-p1' }, { c: shown.p.b, half: '!bg-p2' }].map(({ c, half }) => (
                                            <div key={c.slug} className="flex flex-col bg-surface-card">
                                                <Tile src={c.image} sizes="180px" pad="p-3" className={`w-full h-[130px] ${half}`} />
                                                <div className="p-3.5 flex flex-col gap-1">
                                                    <span className="font-bold leading-[1.25]">{displayName(c)}</span>
                                                    <span className="text-[17px]">{c.price ? `From ${money(c.price)}` : 'Price unknown'}</span>
                                                    {playsUpTo(c) && <span className={quiet}>Plays up to {playsUpTo(c)}</span>}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <Link href={shown.p.href} onClick={remember} className={button.main}>Open comparison</Link>
                                </aside>
                            )}

                            {showPreview && shown?.g && (
                                <aside aria-label={`${shown.g.title} at a glance`} className={aside}>
                                    {shown.g.image && <span data-tone="peach" className="block"><Tile src={shown.g.image} sizes="350px" pad="p-5" className="w-full h-[150px]" /></span>}
                                    <div>
                                        <div className={quiet}>{shown.g.kind === 'best' ? 'Best of list' : 'Article'}</div>
                                        <div className={`mt-1 ${asideTitle}`}>{shown.g.title}</div>
                                        {shown.g.blurb && <p className="mt-2 text-[17px] leading-[1.45]">{shown.g.blurb}</p>}
                                    </div>
                                    <Link href={shown.g.href} onClick={remember} className={button.main}>{shown.g.kind === 'best' ? 'Open the list' : 'Read the article'}</Link>
                                </aside>
                            )}
                        </div>
                    )}
                </div>

                {/* Key hints (keyboards only) */}
                <div className={`hidden md:flex shrink-0 min-h-[46px] items-center gap-6 px-6 border-t border-line ${quiet}`}>
                    <span><b className="text-fg">↑ ↓</b> move</span>
                    <span><b className="text-fg">↵</b> open</span>
                    {q && <span><b className="text-fg">Tab</b> compare in VS</span>}
                    <span className="flex-1" />
                    <span><b className="text-fg">Ctrl K</b> or <b className="text-fg">/</b> opens search anywhere</span>
                </div>
            </div>
        </div>
    );
};

export default GlobalSearch;
