'use client';

import { useLayoutEffect, useMemo, useState, type FC, type ReactNode } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { ArrowLeftRight, ArrowRight, Check, RotateCcw } from 'lucide-react';
import { emulationRows, keySpecs, priceOf, reasons, RATING_LABEL, specGroups, type SpecRow } from '../../lib/arena/compare-view';
import { pairKey } from '../../lib/arena/indexable';
import { buildArenaToken } from '../../lib/arena/resolve';
import { pickShops } from '../../lib/affiliate';
import ShopButtons from '../shop/ShopButtons';
import { circuitScore } from '../../lib/scoring/circuit-score';
import { variantLabel } from '../../lib/variants/label';
import { useScrollRoot } from '../../lib/hooks/useScrollRoot';
import { Dropdown } from '../ds';
import AffiliateDisclosure from '../console/swiss/AffiliateDisclosure';
import DevicePicker, { type PickerConsole } from './DevicePicker';
import { SIDE } from './side';
import { logEvent, setVia } from '../../lib/analytics/events';
import ShareImageButton from '../share/ShareImageButton';
import { renderVsCard, type VsCardSide } from '../../lib/share/vs-card';
import VsCurtain from './VsCurtain';
import { pickedReversed, rememberOrder } from '../../lib/arena/pick-order';

/* The comparison page, rebuilt on the design system (2026-11-29) in the console page's
 * language: breadcrumb + share, centred title, two player boxes (photo, configuration,
 * price, Circuit Score, buy), the scoreboard, then tabs (Key specs, Playability, All
 * specs) and other comparisons. Player 1 is blue and player 2 red all the way down. */

export interface ArenaSide {
    slug: string;
    brand: string;
    brandSlug: string | null;
    name: string;
    label: string;
    image: string | null;
    variants: Record<string, any>[];
    initialVariant: number;
    links: { kind?: string | null; url?: string | null; approved?: boolean | null }[];
    setupEase: number | null;
    community: number | null;
    discontinued: boolean;
}

type Key = 'a' | 'b';
type Tab = 'key' | 'play' | 'all';

const H2: FC<{ id?: string; children: ReactNode; aside?: ReactNode }> = ({ id, children, aside }) => (
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={id} className="font-pixel text-ds-title text-fg">{children}</h2>
        {aside}
    </div>
);

/** A side's value, coloured with a tick when it is the better one. */
function Value({ v, win, side }: { v: string | null; win: boolean; side: Key }) {
    return (
        <span className={`text-ds-label tabular-nums ${win ? `${SIDE[side].text} font-semibold` : v ? 'text-fg' : 'text-fg-muted'} ${side === 'b' ? 'text-right' : ''}`}>
            {win && side === 'b' && <Check size={14} className="inline -mt-0.5 mr-1" aria-label="Better" />}
            {v ?? 'Not listed'}
            {win && side === 'a' && <Check size={14} className="inline -mt-0.5 ml-1" aria-label="Better" />}
        </span>
    );
}

/** The bar leans toward the better side: its share of the pair, inverted when lower wins. */
function Lean({ a, b, lowerWins }: { a: number; b: number; lowerWins: boolean }) {
    const [x, y] = lowerWins ? [b, a] : [a, b];
    const share = Math.round((x / (x + y)) * 100);
    return (
        <span className="flex h-1" aria-hidden="true">
            <span className={`${SIDE.a.bar} ${share >= 50 ? '' : 'opacity-40'}`} style={{ width: `${share}%` }} />
            <span className={`${SIDE.b.bar} ${share <= 50 ? '' : 'opacity-40'}`} style={{ width: `${100 - share}%` }} />
        </span>
    );
}

/** One comparison row: on phones the label sits above the two values, on wider screens between them. */
function Row({ r }: { r: SpecRow }) {
    return (
        <div className="grid grid-cols-2 md:grid-cols-[1fr_11rem_1fr] gap-x-4 gap-y-1 px-4 py-3 border-b border-line last:border-b-0">
            <span className="col-span-2 md:col-span-1 md:order-2 font-mono text-ds-caption text-fg-muted md:text-center self-center">{r.label}</span>
            <span className="md:order-1"><Value v={r.a} win={r.win === 'a'} side="a" /></span>
            <span className="md:order-3 text-right"><Value v={r.b} win={r.win === 'b'} side="b" /></span>
            {r.nums && r.nums.a !== r.nums.b && (
                <span className="col-span-2 md:col-span-3 md:order-4 pt-1.5"><Lean a={r.nums.a} b={r.nums.b} lowerWins={r.nums.lowerWins} /></span>
            )}
        </div>
    );
}

/** Rating with a four-block meter: Struggles one block up to Perfect four. */
function Meter({ rank, win, side }: { rank: number | null; win: boolean; side: Key }) {
    if (rank === null) return <span className={`block font-mono text-ds-caption text-fg-muted ${side === 'b' ? 'text-right' : ''}`}>Not rated</span>;
    const blocks = (
        <span className="flex gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4].map((k) => <span key={k} className={`h-2.5 w-3 ${k <= rank ? SIDE[side].bar : 'bg-line-strong'}`} />)}
        </span>
    );
    const word = <span className={`text-ds-label ${win ? 'text-fg font-semibold' : 'text-fg-secondary'}`}>{RATING_LABEL[rank]}</span>;
    return (
        <span className={`flex items-center gap-2 ${side === 'b' ? 'justify-end' : ''}`}>
            {side === 'a' ? <>{blocks}{word}</> : <>{word}{blocks}</>}
        </span>
    );
}

type ArenaProps = {
    a: ArenaSide;
    b: ArenaSide;
    consoles: PickerConsole[];
    related: { href: string; a: string; b: string }[];
};

/** Shows the two consoles in the order the visitor picked them (lib/arena/pick-order.ts).
 *  Read before paint, so the page never flips in front of them. */
export default function ArenaPage(props: ArenaProps) {
    const { a, b } = props;
    const [flip, setFlip] = useState(false);
    useLayoutEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is browser-only, read before paint
        setFlip(pickedReversed(a.slug, b.slug));
    }, [a.slug, b.slug]);
    return flip
        ? <ArenaView key="flipped" {...props} a={b} b={a} />
        : <ArenaView key="as-is" {...props} />;
}

function ArenaView({ a, b, consoles, related }: ArenaProps) {
    const [ia, setIa] = useState(a.initialVariant);
    const [ib, setIb] = useState(b.initialVariant);
    const [tab, setTab] = useState<Tab>('key');
    const [diffOnly, setDiffOnly] = useState(false);
    const [picking, setPicking] = useState<Key | null>(null);
    const va = useMemo(() => a.variants[ia] ?? {}, [a.variants, ia]);
    const vb = useMemo(() => b.variants[ib] ?? {}, [b.variants, ib]);

    const keys = useMemo(() => keySpecs(va, vb), [va, vb]);
    const emu = useMemo(() => emulationRows(va, vb), [va, vb]);
    const why = useMemo(() => reasons(va, vb), [va, vb]);
    const groups = useMemo(() => specGroups(va, vb), [va, vb]);
    const wins = { a: keys.filter((r) => r.win === 'a').length, b: keys.filter((r) => r.win === 'b').length };
    const emuShown = diffOnly ? emu.filter((r) => r.a !== r.b) : emu;

    const sides = [
        { key: 'a' as const, s: a, v: va, i: ia, set: setIa },
        { key: 'b' as const, s: b, v: vb, i: ib, set: setIb },
    ];
    const byslug = new Map(consoles.map((c) => [c.slug, c]));

    /* A configuration change rewrites the URL to that pair of configurations, so the page
     * can be shared as it stands. The default configuration keeps the plain console slug. */
    const choose = (key: Key, j: number) => {
        (key === 'a' ? setIa : setIb)(j);
        const tok = (s: ArenaSide, k: number) => buildArenaToken(s.slug, k === 0 ? null : s.variants[k]?.slug ?? null);
        const ta = tok(a, key === 'a' ? j : ia), tb = tok(b, key === 'b' ? j : ib);
        history.replaceState(null, '', `/arena/${pairKey(ta, tb)}${window.location.hash}`);
    };
    /* The share image: both players as they stand (chosen configurations) and the key specs. */
    const cardSide = (s: ArenaSide, v: Record<string, any>, i: number): VsCardSide => {
        const prof = v.emulation_profile ?? v.emulation_profiles;
        return {
            brand: s.brand,
            name: s.name,
            config: s.variants.length > 1 && i !== 0 ? variantLabel(v.variant_name) : null,
            price: priceOf(v),
            score: circuitScore(Array.isArray(prof) ? prof[0] : prof, s.setupEase, s.community)?.score ?? null,
            image: v.image_url || s.image,
        };
    };

    const { ref: barRef, past } = useScrollRoot(520);

    const TABS: [Tab, string][] = [['key', 'Key specs'], ['play', 'Playability'], ['all', 'All specs']];

    return (
        <main data-page="vs" className="w-full bg-surface-page text-fg pb-24">
            <VsCurtain scrollTo="wins-section" />
            <div ref={barRef} />

            {/* Sticky bar once the two boxes scroll away */}
            <div
                aria-hidden={!past}
                className={`sticky top-0 z-30 bg-surface-page border-b border-line transition-[opacity,transform] duration-200 motion-reduce:transition-none ${
                    past ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full pointer-events-none'
                }`}
            >
                <div className="max-w-[1400px] mx-auto px-5 md:px-12 h-14 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    {sides.map(({ key, s, v }) => (
                        <div key={key} className={`flex items-center gap-2 min-w-0 ${key === 'b' ? 'order-3 justify-end text-right' : ''}`}>
                            <span className={`w-1 self-stretch ${SIDE[key].bar}`} aria-hidden="true" />
                            <span className="min-w-0">
                                <span className="block text-ds-label text-fg truncate">{s.name}</span>
                                {priceOf(v) && <span className="block font-mono text-ds-caption text-fg-muted">${priceOf(v)}</span>}
                            </span>
                        </div>
                    ))}
                    <span className="order-2 font-pixel text-ds-caption text-fg-muted">VS</span>
                </div>
            </div>

            <div className="max-w-[1400px] mx-auto px-5 md:px-12 -mt-14">
                {/* 1. Breadcrumb + share */}
                <div className="pt-6 mb-6 md:mb-8 flex items-center justify-between gap-4">
                    <nav aria-label="Breadcrumb" className="min-w-0">
                        <ol className="flex items-center gap-1.5 font-mono text-ds-caption overflow-hidden">
                            <li className="shrink-0"><Link href="/arena" className="text-fg-muted hover:text-fg transition-colors">VS Mode</Link></li>
                            <li className="flex items-center gap-1.5 min-w-0" aria-current="page">
                                <span className="text-fg-muted" aria-hidden="true">&rsaquo;</span>
                                <span className="text-fg truncate">{a.name} vs {b.name}</span>
                            </li>
                        </ol>
                    </nav>
                    <div className="shrink-0 flex items-center gap-4">
                        <ShareImageButton
                            className="inline-flex items-center gap-1.5 font-mono text-ds-caption text-fg-muted hover:text-fg transition-colors"
                            drawKey={`${ia}-${ib}`}
                            draw={() => renderVsCard({
                                a: cardSide(a, va, ia),
                                b: cardSide(b, vb, ib),
                                rows: keys,
                                path: window.location.pathname,
                            })}
                            filename={`${a.slug}-vs-${b.slug}.png`}
                            title="Share this fight"
                            shareText={`${a.name} vs ${b.name} on The Retro Circuit:`}
                            alt={`${a.name} vs ${b.name}: photos, prices, Circuit Scores and key specs`}
                        />
                        {/* After the fight: back to an empty VS hub to start another comparison. */}
                        <Link href="/arena" className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-fg-muted text-fg hover:bg-fg hover:text-surface-page font-mono text-ds-caption transition-colors">
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />New fight
                        </Link>
                    </div>
                </div>

                {/* 2. Title */}
                <div className="mb-6 md:mb-8 text-center">
                    <div className="font-mono text-ds-label text-fg-secondary">
                        <span className={SIDE.a.text}>{a.brand}</span> <span className="text-fg-muted">vs</span> <span className={SIDE.b.text}>{b.brand}</span>
                    </div>
                    <h1 className="mt-3 font-pixel text-ds-display-sm md:text-ds-display leading-tight break-words text-balance">
                        <span className={SIDE.a.text}>{a.name}</span>{' '}
                        <span className="text-fg-muted">vs</span>{' '}
                        <span className={SIDE.b.text}>{b.name}</span>
                        <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
                    </h1>
                </div>

                {/* 3. The two players */}
                {/* The arcade split, like a fighter select screen: one box cut by a diagonal into
                    a blue and a red half, each holding its photo, name, price and Circuit Score.
                    Configuration, buy and swap sit underneath as a plain row. */}
                <div className="relative grid grid-cols-2 border border-line overflow-hidden text-white">
                    <span aria-hidden="true" className="vs-half vs-split-a" />
                    <span aria-hidden="true" className="vs-half vs-split-b" />
                    {sides.map(({ key, s, v }) => {
                        const price = priceOf(v);
                        const prof = v.emulation_profile ?? v.emulation_profiles;
                        const score = circuitScore(Array.isArray(prof) ? prof[0] : prof, s.setupEase, s.community);
                        const img = v.image_url || s.image;
                        const b = key === 'b';
                        return (
                            <div key={key} className={`relative min-w-0 flex flex-col p-3 md:p-5 ${b ? 'pl-7 md:pl-20 text-right' : 'pr-7 md:pr-20'}`}>
                                <span className="font-pixel text-ds-caption">{SIDE[key].tag}</span>
                                <div className="h-24 sm:h-36 md:h-44 my-2 md:my-3 flex items-center justify-center">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    {img ? <img src={img} alt={s.label} className="max-h-full max-w-[85%] object-contain" /> : <span className="font-mono text-ds-caption text-white/75">No photo yet</span>}
                                </div>
                                <div className="mt-auto min-w-0">
                                    {s.brandSlug
                                        ? <Link href={`/fabricators/${s.brandSlug}`} className="font-mono text-ds-caption text-white/75 hover:text-white transition-colors">{s.brand}</Link>
                                        : <span className="font-mono text-ds-caption text-white/75">{s.brand}</span>}
                                    <Link href={`/consoles/${s.slug}`} className="block mt-0.5 text-ds-body md:text-ds-heading font-semibold leading-tight hover:underline underline-offset-4 break-words">{s.name}</Link>
                                </div>
                                <div className={`mt-3 flex flex-col sm:flex-row gap-2 sm:gap-6 ${b ? 'sm:justify-end' : ''}`}>
                                    <div>
                                        <div className="font-mono text-ds-caption text-white/75">Launch price</div>
                                        <div className="mt-1 text-ds-heading md:text-ds-number leading-none tabular-nums">{price ? `$${price}` : '—'}</div>
                                    </div>
                                    <div>
                                        <div className="font-mono text-ds-caption text-white/75">Circuit Score</div>
                                        {score ? (
                                            <>
                                                <div className="mt-1 text-ds-heading md:text-ds-number leading-none tabular-nums">{score.score}</div>
                                                <div className={`flex h-1.5 mt-2 w-24 md:w-36 border border-white/40 ${b ? 'ml-auto' : ''}`} aria-hidden="true">
                                                    <span className="bg-violet-500" style={{ width: `${score.parts.reach}%` }} />
                                                    <span className="bg-cyan-400" style={{ width: `${score.parts.polish}%` }} />
                                                    <span className="bg-emerald-400" style={{ width: `${score.parts.feel}%` }} />
                                                </div>
                                            </>
                                        ) : <div className="mt-1 text-ds-body text-white/75">Untested</div>}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <span aria-hidden="true" className="pointer-events-none absolute z-20 left-1/2 top-[5.5rem] sm:top-[7rem] md:top-[8.5rem] -translate-x-1/2 -translate-y-1/2 bg-white text-black font-pixel text-ds-caption md:text-ds-label px-2 py-1.5 md:px-2.5 md:py-2">VS</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 md:gap-6">
                    {sides.map(({ key, s, v, i }) => {
                        const shops = pickShops({ asin: v.amazon_asin, condition: v.amazon_condition, name: s.name, manufacturer: s.brand, links: s.links, discontinued: s.discontinued });
                        return (
                            <div key={key} className="min-w-0 flex flex-col gap-2">
                                {s.variants.length > 1 && (
                                    <Dropdown
                                        label="Configuration"
                                        value={String(i)}
                                        onChange={(x) => choose(key, Number(x))}
                                        options={s.variants.map((x, j) => {
                                            const p = priceOf(x);
                                            return { value: String(j), label: `${variantLabel(x.variant_name)}${p ? ` · $${p}` : ''}` };
                                        })}
                                    />
                                )}
                                <div className="mt-auto flex flex-col gap-2">
                                    <ShopButtons shops={shops} placement={key === 'a' ? 'arena_a' : 'arena_b'} product={s.name} price={priceOf(v)} stack="phone" label="responsive" />
                                    {s.discontinued && <span className="flex items-center justify-center px-3 py-2.5 border border-dashed border-line-strong text-fg-muted font-mono text-ds-label">Discontinued</span>}
                                    <button
                                        type="button"
                                        onClick={() => setPicking(picking === key ? null : key)}
                                        aria-expanded={picking === key}
                                        className="inline-flex items-center justify-center gap-1.5 py-1.5 font-mono text-ds-caption text-fg-muted hover:text-fg transition-colors"
                                    >
                                        <ArrowLeftRight size={14} strokeWidth={1.5} aria-hidden="true" /> Swap for another
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
                {picking && (
                    <div className={`mt-2 border ${SIDE[picking].box} p-4`}
                        onClickCapture={(e) => {
                            // Swapping one side counts as a new pair picked (owner, 2026-12-06).
                            const href = (e.target as Element).closest?.('a[href]')?.getAttribute('href');
                            const pair = href?.replace(/^\/arena\//, '').split('-vs-');
                            if (pair?.length === 2) { logEvent('vs_pick', { a: pair[0], b: pair[1], from: 'swap' }); setVia('vs'); }
                            // Keep the console that stays on its side, and the new one on the side being swapped.
                            const picked = pair?.find((s) => s !== (picking === 'a' ? b.slug : a.slug));
                            if (picked) { if (picking === 'a') rememberOrder(picked, b.slug); else rememberOrder(a.slug, picked); }
                        }}>
                        <DevicePicker
                            consoles={consoles.filter((c) => c.slug !== a.slug && c.slug !== b.slug)}
                            hrefFor={(slug) => `/arena/${picking === 'a' ? pairKey(slug, b.slug) : pairKey(a.slug, slug)}`}
                            label={`Swap the ${picking === 'a' ? a.name : b.name} for`}
                            autoFocus
                        />
                    </div>
                )}
                <AffiliateDisclosure compact className="mt-2 text-left" />

                {/* 4. Scoreboard: key specs won, then the reasons to pick each */}
                <section id="wins-section" className="mt-14 scroll-mt-20" aria-labelledby="wins">
                    <H2 id="wins">Where each one wins</H2>
                    <div className="border border-line bg-surface-card">
                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 md:px-6 py-4 border-b border-line">
                            <span className="text-ds-label font-semibold text-fg truncate">{a.name}</span>
                            <span className="font-pixel text-ds-title md:text-ds-display-sm flex items-center gap-3 tabular-nums">
                                <span className={SIDE.a.text}>{wins.a}</span>
                                <span className="text-fg-muted">:</span>
                                <span className={SIDE.b.text}>{wins.b}</span>
                            </span>
                            <span className="text-ds-label font-semibold text-fg text-right truncate">{b.name}</span>
                        </div>
                        <div className="grid md:grid-cols-2">
                            {sides.map(({ key, s }) => (
                                <div key={key} className={`px-4 md:px-6 py-5 border-l-2 ${SIDE[key].left} ${key === 'a' ? 'bg-blue-950/30 border-b md:border-b-0 md:border-r border-line' : 'bg-red-950/30'}`}>
                                    <p className="text-ds-label font-semibold text-fg">Pick the {s.name} for</p>
                                    {why[key].length ? (
                                        <ul className="mt-3 space-y-2">
                                            {why[key].map((r) => (
                                                <li key={r} className="flex gap-2.5 text-ds-body text-fg-secondary">
                                                    <Check size={16} className={`mt-0.5 shrink-0 ${SIDE[key].text}`} aria-hidden="true" />{r}
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="mt-3 text-ds-body text-fg-muted">Nothing stands out on the specs we track.</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                    <p className="mt-2 font-mono text-ds-caption text-fg-muted">
                        {wins.a === wins.b ? 'Level on the key specs.' : `The ${wins.a > wins.b ? a.name : b.name} wins ${Math.max(wins.a, wins.b)} of the ${wins.a + wins.b} key specs that differ.`}
                    </p>
                </section>

                {/* 5. Tabs */}
                <div className="mt-12">
                    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line">
                        <div role="tablist" aria-label="Comparison" className="flex">
                            {TABS.map(([id, label]) => (
                                <button
                                    key={id}
                                    type="button"
                                    role="tab"
                                    id={`tab-${id}`}
                                    aria-selected={tab === id}
                                    aria-controls={`panel-${id}`}
                                    onClick={() => setTab(id)}
                                    className={`px-3 md:px-4 py-3.5 -mb-px font-mono text-ds-label whitespace-nowrap border-b-2 transition-colors ${
                                        tab === id ? 'text-fg border-violet-500' : 'text-fg-muted border-transparent hover:text-fg'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        {tab !== 'key' && (
                            <label className="py-2 inline-flex items-center gap-2 font-mono text-ds-caption text-fg-secondary cursor-pointer select-none">
                                <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} className="accent-violet-500 w-4 h-4" />
                                Only differences
                            </label>
                        )}
                    </div>

                    <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-6">
                        {tab === 'key' && (
                            <div className="border border-line bg-surface-card">{keys.map((r) => <Row key={r.label} r={r} />)}</div>
                        )}

                        {tab === 'play' && (
                            emuShown.length > 0 ? (
                                <div className="border border-line bg-surface-card">
                                    {emuShown.map((r) => (
                                        <div key={r.label} className="grid grid-cols-2 md:grid-cols-[1fr_11rem_1fr] gap-x-4 gap-y-1.5 px-4 py-3 border-b border-line last:border-b-0">
                                            <span className="col-span-2 md:col-span-1 md:order-2 font-mono text-ds-caption text-fg-muted md:text-center self-center">{r.label}</span>
                                            <span className="md:order-1"><Meter rank={r.a} win={r.win === 'a'} side="a" /></span>
                                            <span className="md:order-3"><Meter rank={r.b} win={r.win === 'b'} side="b" /></span>
                                        </div>
                                    ))}
                                </div>
                            ) : <p className="text-ds-body text-fg-muted">{emu.length ? 'They play every tested system the same.' : 'Neither has been tested yet.'}</p>
                        )}

                        {tab === 'all' && (
                            <div className="space-y-8">
                                {groups.map((g) => {
                                    const rows = diffOnly ? g.rows.filter((r) => r.a !== r.b) : g.rows;
                                    if (!rows.length) return null;
                                    return (
                                        <div key={g.title}>
                                            <h3 className="mb-2 font-mono text-ds-label text-cyan-400">{g.title}</h3>
                                            <div className="border border-line bg-surface-card">{rows.map((r) => <Row key={r.label} r={r} />)}</div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* 6. Other comparisons */}
                {related.length > 0 && (
                    <section className="mt-16 border-t border-line pt-10" aria-labelledby="more">
                        <H2 id="more" aside={<Link href="/arena" className="inline-flex items-center gap-1.5 font-mono text-ds-caption text-fg-muted hover:text-fg transition-colors">Pick your own <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" /></Link>}>
                            Other comparisons
                        </H2>
                        <ul className="grid grid-cols-1 md:grid-cols-2 pl-px pt-px">
                            {related.map((p) => {
                                const x = byslug.get(p.a), y = byslug.get(p.b);
                                if (!x || !y) return null;
                                return (
                                    <li key={p.href} className="-ml-px -mt-px">
                                        <Link href={p.href} className="group flex items-center gap-3 px-4 py-3 border border-line bg-surface-card hover:bg-surface-raised transition-colors">
                                            <span className="min-w-0 flex-1 truncate text-ds-label text-fg">
                                                {x.label} <span className="font-mono text-ds-caption text-fg-muted mx-1">vs</span> {y.label}
                                            </span>
                                            <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-fg-muted group-hover:text-fg transition-colors" />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}
            </div>
        </main>
    );
}
