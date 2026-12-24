'use client';

import { useLayoutEffect, useMemo, useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { ArrowLeftRight, Check } from 'lucide-react';
import { emulationRows, keySpecs, priceOf, reasons, RATING_LABEL, specGroups, type SpecRow } from '../../lib/arena/compare-view';
import { pairKey } from '../../lib/arena/indexable';
import { buildArenaToken } from '../../lib/arena/resolve';
import { pickShops } from '../../lib/affiliate';
import ShopButtons from '../shop/ShopButtons';
import { circuitScore } from '../../lib/scoring/circuit-score';
import { variantLabel } from '../../lib/variants/label';
import { useScrollRoot } from '../../lib/hooks/useScrollRoot';
import { money } from '../../lib/utils/money';
import AffiliateDisclosure from '../console/swiss/AffiliateDisclosure';
import { Dropdown } from '../look/controls';
import { BandLine, Look, Section } from '../look/Look';
import { button, COLUMN, h1, h3, inlineLink, whole } from '../look/styles';
import DevicePicker, { type PickerConsole } from './DevicePicker';
import PairList from './PairList';
import VsBadge from './VsBadge';
import './vs.css';
import { logEvent, setVia } from '../../lib/analytics/events';
import ShareImageButton from '../share/ShareImageButton';
import { renderVsCard, type VsCardSide } from '../../lib/share/vs-card';
import VsCurtain from './VsCurtain';
import { pickedReversed, rememberOrder } from '../../lib/arena/pick-order';

/* The comparison page: a split top (player 1 blue, player 2 red, cut by a diagonal) with both
 * photos, names, prices and Circuit Scores, then versions and shops, where each one wins, the
 * specs in tabs, and other comparisons. A side keeps its colour all the way down (`data-side`). */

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

/** A side's value, in its colour with a tick when it is the better one. */
function Value({ v, win, side }: { v: string | null; win: boolean; side: Key }) {
    const tick = <Check size={20} strokeWidth={3} className="inline -mt-1 shrink-0" aria-label="Better" />;
    return (
        <span className={`text-[18px] lg:text-[19px] leading-[1.35] break-words ${win ? 'text-link font-bold' : v ? '' : 'text-fg-secondary'}`}>
            {win && side === 'b' && <>{tick} </>}{v ? whole(v) : 'Not listed'}{win && side === 'a' && <> {tick}</>}
        </span>
    );
}

/** The bar leans toward the better side: its share of the pair, inverted when lower wins. */
function Lean({ a, b, lowerWins }: { a: number; b: number; lowerWins: boolean }) {
    const [x, y] = lowerWins ? [b, a] : [a, b];
    const share = Math.round((x / (x + y)) * 100);
    return (
        <span className="flex gap-0.5 h-2" aria-hidden="true">
            <span data-side="a" className={share >= 50 ? 'bg-link' : 'bg-band-soft'} style={{ width: `${share}%` }} />
            <span data-side="b" className={share <= 50 ? 'bg-link' : 'bg-band-soft'} style={{ width: `${100 - share}%` }} />
        </span>
    );
}

/** What is compared, over its two values on phones and between them on wider screens. */
function Pair({ label, a, b, foot }: { label: string; a: React.ReactNode; b: React.ReactNode; foot?: React.ReactNode }) {
    return (
        <div className="grid grid-cols-2 md:grid-cols-[1fr_minmax(150px,220px)_1fr] gap-x-6 gap-y-1 py-4 border-t border-line first:border-t-0">
            <span className="col-span-2 md:col-span-1 md:order-2 self-center text-[17px] leading-[1.35] text-fg-secondary md:text-center">{label}</span>
            <span data-side="a" className="md:order-1">{a}</span>
            <span data-side="b" className="md:order-3 text-right">{b}</span>
            {foot && <span className="col-span-2 md:col-span-3 md:order-4 pt-2">{foot}</span>}
        </div>
    );
}

const Row = ({ r }: { r: SpecRow }) => (
    <Pair
        label={r.label}
        a={<Value v={r.a} win={r.win === 'a'} side="a" />}
        b={<Value v={r.b} win={r.win === 'b'} side="b" />}
        foot={r.nums && r.nums.a !== r.nums.b ? <Lean a={r.nums.a} b={r.nums.b} lowerWins={r.nums.lowerWins} /> : null}
    />
);

/** Rating with a four-block meter: Struggles one block up to Perfect four. */
function Meter({ rank, win, side }: { rank: number | null; win: boolean; side: Key }) {
    if (rank === null) return <span className="text-[18px] text-fg-secondary">Not rated</span>;
    const blocks = (
        <span className="flex gap-[3px]" aria-hidden="true">
            {[1, 2, 3, 4].map((k) => <span key={k} className={`h-4 w-3.5 lg:w-5 ${k <= rank ? 'bg-link' : 'bg-track'}`} />)}
        </span>
    );
    return (
        <span className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${side === 'b' ? 'flex-row-reverse' : ''}`}>
            {blocks}<span className={`text-[18px] lg:text-[19px] leading-[1.35] ${win ? 'font-bold' : 'text-fg-secondary'}`}>{RATING_LABEL[rank]}</span>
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

    const { ref: barRef, past } = useScrollRoot(560);

    const TABS: [Tab, string][] = [['key', 'Key specs'], ['play', 'Playability'], ['all', 'All specs']];
    const nameSize = (() => {
        const n = Math.max(a.name.length, b.name.length);
        return n <= 12 ? 'text-[26px] md:text-[40px] lg:text-[54px]' : n <= 20 ? 'text-[23px] md:text-[34px] lg:text-[44px]' : 'text-[21px] md:text-[29px] lg:text-[36px]';
    })();

    return (
        <Look page="vs" tone="blue" className="pb-10 lg:pb-16">
            <VsCurtain scrollTo="wins-section" />
            <div ref={barRef} />

            {/* Who is on which side, once the top has scrolled away. */}
            <div className="sticky top-0 z-30 h-0">
                <div aria-hidden={!past} className={`vs-wide absolute inset-x-0 top-0 grid grid-cols-2 transition-opacity duration-200 motion-reduce:transition-none ${past ? 'opacity-100' : 'opacity-0 invisible'}`}>
                    {sides.map(({ key, s, v }) => (
                        <div key={key} data-side={key} className="min-w-0 h-14 lg:h-16 bg-band text-band-ink">
                            <div className={`h-full max-w-[560px] px-5 lg:px-10 flex flex-col justify-center lg:items-center lg:justify-between lg:gap-6 leading-[1.2] ${key === 'a' ? 'ml-auto lg:flex-row' : 'mr-auto text-right lg:flex-row-reverse'}`}>
                                <span className="min-w-0 text-[17px] lg:text-[20px] font-bold truncate">{s.name}</span>
                                {priceOf(v) && <span className="text-[16px] lg:text-[19px]">{money(priceOf(v)!)}</span>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="cp-band vs-wide relative">
                {(['a', 'b'] as const).map((k) => (
                    <span key={k} data-side={k} aria-hidden="true" className={`absolute inset-y-0 w-1/2 ${k === 'a' ? 'left-0' : 'right-0'}`}><span className={`vs-half vs-half-${k}`} /></span>
                ))}
                <div data-side="a" className={`relative ${COLUMN} pt-2.5 lg:pt-5 text-band-ink`}>
                    <BandLine
                        crumbs={[{ label: 'VS Mode', href: '/arena' }]}
                        aside={(
                            <div data-side="b" className="flex items-center gap-5 lg:gap-7 text-band-ink">
                                <ShareImageButton
                                    className="inline-flex items-center gap-2 min-h-[44px] font-semibold hover:underline underline-offset-4"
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
                                <Link href="/arena" className="inline-flex items-center min-h-[44px] font-semibold underline underline-offset-4 decoration-1 hover:decoration-2">New fight</Link>
                            </div>
                        )}
                    />
                    <h1 className="sr-only">{a.label} vs {b.label}</h1>

                    <div className="relative grid grid-cols-2 pt-3 lg:pt-6 pb-6 lg:pb-10">
                        {sides.map(({ key, s, v }) => {
                            const price = priceOf(v);
                            const prof = v.emulation_profile ?? v.emulation_profiles;
                            const score = circuitScore(Array.isArray(prof) ? prof[0] : prof, s.setupEase, s.community);
                            const img = v.image_url || s.image;
                            const right = key === 'b';
                            const figure = 'block text-[28px] md:text-[36px] lg:text-[46px] leading-none font-extrabold tracking-[-0.02em]';
                            const under = 'mt-1 lg:mt-1.5 block text-[16px] lg:text-[17px] leading-[1.3] text-band-soft';
                            return (
                                <div key={key} data-side={key} className={`min-w-0 flex flex-col text-band-ink ${right ? 'pl-6 md:pl-16 text-right' : 'pr-6 md:pr-16'}`}>
                                    <span className="font-pixel text-[18px] lg:text-[24px] leading-none"><span className="sr-only">Player </span><span aria-hidden="true">P</span>{right ? 2 : 1}</span>
                                    <span className="h-[120px] md:h-[200px] lg:h-[270px] my-4 lg:my-5 flex items-center justify-center">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        {img ? <img src={img} alt={s.label} decoding="async" fetchPriority="high" className="max-h-full max-w-full object-contain" /> : <span className="text-[17px] text-band-soft">No photo yet</span>}
                                    </span>
                                    <span className="mt-auto">
                                        {s.brandSlug
                                            ? <Link href={`/fabricators/${s.brandSlug}`} className="inline-flex items-center min-h-[36px] text-[17px] text-band-soft underline underline-offset-4 decoration-1 hover:text-band-ink hover:decoration-2">{s.brand}</Link>
                                            : <span className="text-[17px] text-band-soft">{s.brand}</span>}
                                        <Link href={`/consoles/${s.slug}`} className={`block ${h1} !leading-[1.06] ${nameSize} hover:underline underline-offset-4 decoration-2`}>{whole(s.name)}</Link>
                                    </span>
                                    <span className={`mt-4 lg:mt-6 flex flex-col sm:flex-row gap-x-12 gap-y-3.5 ${right ? 'sm:justify-end' : ''}`}>
                                        <span>
                                            <span className={figure}>{price ? money(price) : 'Unknown'}</span>
                                            <span className={under}>launch price</span>
                                        </span>
                                        <span>
                                            <span className={figure}>{score ? score.score : 'Untested'}</span>
                                            <span className={under}>{score ? 'out of 100' : 'Circuit Score'}</span>
                                        </span>
                                    </span>
                                </div>
                            );
                        })}
                        <VsBadge className="absolute z-20 left-1/2 top-[98px] md:top-[140px] lg:top-[200px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                </div>
            </div>

            <section aria-label="Versions and shops" className={`${COLUMN} pt-6 lg:pt-9`}>
                <div className="grid grid-cols-2 gap-x-4 md:gap-x-16 lg:gap-x-24">
                    {sides.map(({ key, s, v, i }) => {
                        const shops = pickShops({ asin: v.amazon_asin, condition: v.amazon_condition, name: s.name, manufacturer: s.brand, links: s.links, discontinued: s.discontinued });
                        return (
                            <div key={key} data-side={key} className="min-w-0 flex flex-col gap-3">
                                {s.variants.length > 1 && (
                                    <Dropdown
                                        label="Version"
                                        // Two narrow columns on phones: the button may take two lines, and the list is wider than it.
                                        className={`[&_ul]:min-w-[270px] [&_button]:max-md:h-auto [&_button]:max-md:min-h-[52px] [&_button]:max-md:py-2 [&_button]:max-md:px-3 [&_button]:max-md:leading-[1.3] [&_button>span]:max-md:whitespace-normal ${key === 'b' ? '[&_ul]:left-auto' : ''}`}
                                        value={String(i)}
                                        onChange={(x) => choose(key, Number(x))}
                                        options={s.variants.map((x, j) => {
                                            const p = priceOf(x);
                                            return { value: String(j), label: `${variantLabel(x.variant_name)}${p ? ` · ${money(p)}` : ''}` };
                                        })}
                                    />
                                )}
                                <div className="mt-auto flex flex-col gap-2.5">
                                    <ShopButtons shops={shops} placement={key === 'a' ? 'arena_a' : 'arena_b'} product={s.name} price={priceOf(v)} stack="phone" label="responsive" tone="buy" size="lg" className="!gap-2.5" />
                                    {s.discontinued && <span className="flex items-center justify-center min-h-[52px] px-3 border-2 border-line text-fg-secondary text-center">No longer made</span>}
                                    <button
                                        type="button"
                                        onClick={() => setPicking(picking === key ? null : key)}
                                        aria-expanded={picking === key}
                                        className={`${button.line} !px-3 aria-expanded:border-link`}
                                    >
                                        <ArrowLeftRight size={20} strokeWidth={2} aria-hidden="true" className="shrink-0 hidden sm:block" /> <span>Swap<span className="hidden sm:inline"> for another</span></span>
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
                {picking && (
                    <div data-side={picking} className="mt-3 bg-surface-card p-5 lg:p-6"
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
                <AffiliateDisclosure compact className="mt-3 !font-read !text-[16px]" />
            </section>

            {/* Key specs won, then the reasons to pick each. */}
            <Section id="wins-section" title="Where each one wins">
                <div className="grid md:grid-cols-2 gap-4 lg:gap-6">
                    {sides.map(({ key, s }) => (
                        <div key={key} data-side={key} className="flex flex-col bg-surface-card">
                            <div className="flex items-center justify-between gap-4 px-5 lg:px-7 py-3.5 lg:py-4 bg-band text-band-ink">
                                <span className="min-w-0 text-[20px] lg:text-[24px] leading-[1.2] font-extrabold">{whole(s.name)}</span>
                                <span className="shrink-0 font-pixel text-[26px] lg:text-[34px] leading-none pt-1">{wins[key]}<span className="sr-only"> key specs won</span></span>
                            </div>
                            <div className="px-5 lg:px-7 py-5 lg:py-6">
                                {why[key].length ? (
                                    <>
                                        <h3 className={h3}>Pick it for</h3>
                                        <ul className="mt-3 flex flex-col gap-2.5 text-[19px] leading-[1.4]">
                                            {why[key].map((r) => (
                                                <li key={r} className="flex gap-3">
                                                    <Check size={22} strokeWidth={3} className="mt-[3px] shrink-0 text-link" aria-hidden="true" />{whole(r)}
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                ) : (
                                    <p className="text-fg-secondary">Nothing stands out on the specs we track.</p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
                <p className="mt-4 text-[19px] leading-[1.45]">
                    {wins.a === wins.b ? 'Level on the key specs.' : `The ${wins.a > wins.b ? a.name : b.name} wins ${Math.max(wins.a, wins.b)} of the ${wins.a + wins.b} key specs that differ.`}
                </p>
            </Section>

            <Section id="specs" title="Side by side">
                <div className="md:flex md:justify-between md:border-b-2 border-line">
                    <div role="tablist" aria-label="Comparison" className="flex gap-6 lg:gap-9 max-md:border-b-2 border-line">
                        {TABS.map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                role="tab"
                                id={`tab-${id}`}
                                aria-selected={tab === id}
                                aria-controls={`panel-${id}`}
                                onClick={() => setTab(id)}
                                className={`min-h-[52px] -mb-0.5 text-[18px] lg:text-[20px] whitespace-nowrap border-b-4 transition-colors ${
                                    tab === id ? 'text-fg font-bold border-link' : 'text-fg-secondary border-transparent hover:text-fg'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                    {tab !== 'key' && (
                        <label className="flex items-center gap-3 min-h-[52px] cursor-pointer select-none">
                            <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} className="accent-[#8b5cf6] w-5 h-5" />
                            Only differences
                        </label>
                    )}
                </div>

                <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-2">
                    {tab === 'key' && keys.map((r) => <Row key={r.label} r={r} />)}

                    {tab === 'play' && (
                        emuShown.length > 0 ? emuShown.map((r) => (
                            <Pair
                                key={r.label}
                                label={r.label}
                                a={<Meter rank={r.a} win={r.win === 'a'} side="a" />}
                                b={<Meter rank={r.b} win={r.win === 'b'} side="b" />}
                            />
                        )) : <p className="pt-4 text-[19px]">{emu.length ? 'They play every tested system the same.' : 'Neither has been tested yet.'}</p>
                    )}

                    {tab === 'all' && groups.map((g) => {
                        const rows = diffOnly ? g.rows.filter((r) => r.a !== r.b) : g.rows;
                        if (!rows.length) return null;
                        return (
                            <div key={g.title} className="pt-7">
                                <h3 className={`${h3} pb-2 border-b border-line`}>{g.title}</h3>
                                {rows.map((r) => <Row key={r.label} r={r} />)}
                            </div>
                        );
                    })}
                </div>
            </Section>

            {related.length > 0 && (
                <Section id="more" title="Other comparisons" aside={<Link href="/arena" className={`${inlineLink} inline-flex items-center min-h-[44px]`}>Pick your own</Link>}>
                    <PairList pairs={related} consoles={consoles} />
                </Section>
            )}
        </Look>
    );
}
