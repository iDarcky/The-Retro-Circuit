'use client';

import SuggestFix from '../ds/SuggestFix';
import { useEffect, useMemo, useRef, useState, type FC } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { ChevronLeft, ChevronRight, Info, Plus, Minus } from 'lucide-react';
import { CIRCUIT_SCORE_ARTICLE } from '../../lib/articles/slugs';
import type { ConsoleDetails, ConsoleVariant } from '../../lib/types';
import type { CatalogueStats } from '../../app/actions/scoring';
import { pickShops, withAffiliate, vendorName, shopName } from '../../lib/affiliate';
import ShopButtons from '../shop/ShopButtons';
import ConsoleLinksSection, { type LinkGroup } from './ConsoleLinksSection';
import { circuitScore, percentileOf, bandOf, BAND_LABELS, MIN_POPULATION_FOR_RANK } from '../../lib/scoring/circuit-score';
import { variantLabel } from '../../lib/variants/label';
import { useScrollRoot } from '../../lib/hooks/useScrollRoot';
import { Dropdown, ClampText } from '../ds';
import ShareImageButton from '../share/ShareImageButton';
import { renderConsoleCard } from '../../lib/share/console-card';
import DeviceCard, { type CardDevice } from '../browse-v2/DeviceCard';
import PlayabilityChips from './PlayabilityChips';
import { SYSTEM_TIERS, SCORE_MAP } from '../../lib/config/emulation';
import TechnicalReference from '../console/swiss/TechnicalReference';
import AffiliateDisclosure from '../console/swiss/AffiliateDisclosure';
import { storageLabel } from '../../lib/utils/storage';
import CheckedBit from './CheckedBit';
import AwardBadges from './AwardBadges';
import type { AwardBadge } from '../../lib/awards/badges';
import TypeRibbon, { isTypeKind } from './TypeRibbon';
import PlayTodayBox from './PlayTodayBox';
import type { PlayToday } from '../../lib/consoles/play-today';
import { chipOf as chipRow, tierLabel, TIER_MEANING, type ChipTier } from '../../lib/chips/tier';

/* The console page, rebuilt on the design system (agreed outline, 2026-11-29):
 *   breadcrumb + share · brand, name, one line · photo · buy box · six key specs
 *   · About · Playability, then Specs · Links · Similar handhelds.
 * plus a bar that sticks once the top scrolls away. Phones use the same order. */

export interface Shot { id: string; url: string; alt_text: string | null }

interface Props {
    console: ConsoleDetails;
    shots: Shot[];
    pixelFallback: boolean;
    catalogueStats?: CatalogueStats;
    similar: CardDevice[];
    successor?: { name: string; slug: string } | null;
    /** Classic pages: the hand-picked modern handheld that plays its games. */
    playToday?: PlayToday | null;
    /** Awards this console won (lib/awards/badges.ts). */
    awards?: AwardBadge[];
}

type Merged = Record<string, any>;

const OS_LABEL: Record<string, string> = {
    android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS', proprietary: 'Own OS', other: 'Other OS',
};
/** Kinds that run their own games natively: playability only shows when someone graded it. */
const NATIVE_KINDS = new Set(['legacy', 'fpga']);
const CATEGORY_LABEL: Record<string, string> = { emulation: 'Emulation', pc_gaming: 'PC', fpga: 'FPGA', legacy: 'Original' };
const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1).toLowerCase();
const priceOf = (v?: Merged | null): number | null => {
    const p = v?.price_launch_usd ?? null;
    return typeof p === 'number' && p > 0 ? p : null;
};

/* ---------- Photo: arrows, position bars and swipe when there is more than one ---------- */
const Photo: FC<{ shots: Shot[]; name: string; pixel: boolean; kind?: string | null; className?: string }> = ({ shots, name, pixel, kind, className = '' }) => {
    const [i, setI] = useState(0);
    const startX = useRef<number | null>(null);
    const n = shots.length;
    const go = (d: number) => setI((k) => (k + d + n) % n);
    const shot = shots[Math.min(i, Math.max(n - 1, 0))];

    return (
        <div
            className={`relative w-full aspect-[4/3] ${className} bg-surface-raised border border-line flex items-center justify-center overflow-hidden select-none`}
            onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
                if (startX.current === null || n < 2) return;
                const dx = e.changedTouches[0].clientX - startX.current;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                startX.current = null;
            }}
        >
            {shot ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                    key={shot.url}
                    src={shot.url}
                    alt={shot.alt_text || name}
                    fetchPriority="high"
                    decoding="async"
                    draggable={false}
                    className={`max-w-[84%] max-h-[84%] object-contain ${pixel ? '[image-rendering:pixelated]' : ''}`}
                />
            ) : (
                <span className="font-mono text-ds-label text-fg-muted">No photo yet</span>
            )}
            {isTypeKind(kind) && <TypeRibbon kind={kind} />}
            {n > 1 && (
                <>
                    {([-1, 1] as const).map((d) => (
                        <button
                            key={d}
                            type="button"
                            onClick={() => go(d)}
                            aria-label={d < 0 ? 'Previous photo' : 'Next photo'}
                            className={`absolute top-1/2 -translate-y-1/2 ${d < 0 ? 'left-2' : 'right-2'} h-9 w-9 flex items-center justify-center border border-line bg-surface-page/80 text-fg-secondary hover:text-fg hover:border-fg-muted transition-colors`}
                        >
                            {d < 0 ? <ChevronLeft size={18} strokeWidth={1.5} /> : <ChevronRight size={18} strokeWidth={1.5} />}
                        </button>
                    ))}
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5" aria-hidden="true">
                        {shots.map((s, k) => <span key={s.id} className={`h-1.5 w-4 ${k === i ? 'bg-fg' : 'bg-line-strong'}`} />)}
                    </div>
                    <span className="sr-only" aria-live="polite">Photo {i + 1} of {n}</span>
                </>
            )}
        </div>
    );
};

/* ---------- Section title, the same everywhere below the fold ---------- */
const H2: FC<{ id?: string; children: React.ReactNode; aside?: React.ReactNode }> = ({ id, children, aside }) => (
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={id} className="font-pixel text-ds-title text-fg">{children}</h2>
        {aside && <div className="font-mono text-ds-caption text-fg-muted">{aside}</div>}
    </div>
);

export default function ConsolePage({ console: c, shots, pixelFallback, catalogueStats, similar, successor, playToday, awards = [] }: Props) {
    const variants: ConsoleVariant[] = useMemo(() => c.variants ?? [], [c.variants]);
    const defaultId = (variants.find((v) => v.is_default) ?? variants[0])?.id ?? '';
    const [variantId, setVariantId] = useState(defaultId);

    // ?variant=<slug> picks a configuration. Read after load so the page stays static.
    useEffect(() => {
        const slug = new URLSearchParams(window.location.search).get('variant');
        const hit = slug ? variants.find((v) => (v as any).slug === slug) : null;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the page is static, so the URL is read in the browser
        if (hit) setVariantId(hit.id);
    }, [variants]);

    const variant = variants.find((v) => v.id === variantId) ?? null;
    const specs: Merged = useMemo(() => ({ ...(c.specs || {}), ...(variant || {}) }), [c.specs, variant]);
    const profile = specs.emulation_profile || specs.emulation_profiles;
    const hasGrades = !!profile && SYSTEM_TIERS.some((t) => t.systems.some((sys) => (SCORE_MAP[String((profile as any)[sys.key] ?? '')] ?? 0) > 0));

    const chooseVariant = (id: string) => {
        setVariantId(id);
        const v = variants.find((x) => x.id === id) as any;
        const url = new URL(window.location.href);
        if (v?.slug && id !== defaultId) url.searchParams.set('variant', v.slug); else url.searchParams.delete('variant');
        history.replaceState(null, '', url.toString());
    };

    /* Pros and cons: only what is saved in the admin, where they are drafted from the
       specs and checked by hand. */
    const own = (xs: unknown) => (Array.isArray(xs) ? xs.filter((x) => typeof x === 'string' && x.trim()) as string[] : []);
    const prosCons = { pros: own((c as any).pros), cons: own((c as any).cons) };
    const httpsOnly = (u: unknown) => (/^https:\/\/\S+$/.test(String(u ?? '')) ? String(u) : null);
    const archivedOfficial = httpsOnly(c.archived_official_url);
    const officialPage = httpsOnly((c as any).official_url);

    /* Facts */
    const brand = c.manufacturer?.name;
    const brandSlug = c.manufacturer?.slug;
    const price = priceOf(variant ?? specs);
    const score = circuitScore(profile, c.setup_ease_score, c.community_score);
    const tierStats = score && catalogueStats ? catalogueStats[score.reach] : undefined;
    const rankable = (tierStats?.scores.length ?? 0) >= MIN_POPULATION_FOR_RANK;
    const pricePct = price && rankable && tierStats?.prices.length ? percentileOf(price, tierStats.prices) : null;
    const priceBand = pricePct !== null ? bandOf(1 - pricePct) : null;

    const year = specs.release_date ? String(specs.release_date).slice(0, 4) : null;
    const os = specs.os_family
        ? [OS_LABEL[specs.os_family] ?? cap(specs.os_family), specs.os_version].filter(Boolean).join(' ')
        : null;
    const meta = [
        CATEGORY_LABEL[String(c.device_category ?? '')] ?? null,
        c.form_factor ? cap(String(c.form_factor)) : null,
        year,
    ].filter(Boolean).join(' · ');

    const dims = [specs.width_mm, specs.height_mm, specs.depth_mm].every(Boolean)
        ? `${specs.width_mm} × ${specs.height_mm} × ${specs.depth_mm} mm` : null;
    const ram = specs.ram_mb ? (specs.ram_mb >= 1024 ? `${parseFloat((specs.ram_mb / 1024).toFixed(1))} GB` : `${specs.ram_mb} MB`) : null;
    const keySpecs = ([
        ['Chip', specs.soc_name || specs.cpu_model || null, os || specs.soc_vendor || null],
        ['Screen', specs.screen_size_inch ? `${specs.screen_size_inch}"` : null, specs.display_type || null],
        ['Resolution', specs.screen_resolution_x && specs.screen_resolution_y ? `${specs.screen_resolution_x} × ${specs.screen_resolution_y}` : null, null],
        ['Memory', ram, storageLabel((specs as any).storage_mb) ? `${storageLabel((specs as any).storage_mb)} storage` : null],
        ['Battery', specs.battery_capacity_mah ? `${specs.battery_capacity_mah} mAh` : specs.battery_capacity_wh ? `${specs.battery_capacity_wh} Wh` : null, null],
        ['Weight', specs.weight_g ? `${Math.round(Number(specs.weight_g))} g` : null, dims],
    ] as [string, string | null, string | null][]).filter(([, v]) => v);
    // Chip and OS link to their pages (/consoles/chip/..., /consoles/os/...), which list every
    // handheld sharing them. Same slug rule as lib/config/facets.ts, kept inline because that
    // file reads the database and this is a client component.
    const facetParam = (v: string) => v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const KEY_HREF: Record<string, [string | null, string | null]> = {
        Chip: [
            specs.soc_name ? `/consoles/chip/${facetParam(String(specs.soc_name))}` : null,
            specs.os_family ? `/consoles/os/${facetParam(String(specs.os_family))}` : specs.soc_vendor ? `/consoles/vendor/${facetParam(String(specs.soc_vendor))}` : null,
        ],
    };
    /* Tier from the chip tier list, shown beside "Chip". Original hardware and FPGA
     * ("Not ranked") and chips not rated yet show nothing. */
    const chipTier = (() => {
        const t = chipRow(variant)?.tier;
        const label = tierLabel(t);
        return t && t !== 'NR' && label ? { label, meaning: TIER_MEANING[t as ChipTier] } : null;
    })();
    const KEY_ACCENT: Record<string, string> = {
        Chip: 'border-t-violet-500', Screen: 'border-t-cyan-400', Resolution: 'border-t-cyan-400',
        Memory: 'border-t-blue-400', Battery: 'border-t-emerald-400', Weight: 'border-t-pink-400',
    };

    const discontinued = (c as any).release_status === 'discontinued';
    /* Shops: Amazon and AliExpress as equal buttons (owner, 2026-12-07). A discontinued
     * console only shows a listing picked by hand, usually Amazon Renewed (owner, 2026-12-08). */
    const shops = pickShops({
        asin: variant?.amazon_asin, condition: (variant as any)?.amazon_condition, name: c.name, manufacturer: brand,
        links: (c as any).links, discontinued,
    });
    const compareUrl = `/arena/${c.slug}${(variant as any)?.slug ? `-${(variant as any).slug}` : ''}-vs-select`;

    /* Links section: plain links, grouped. Only approved rows from console_links. */
    const approvedLinks = ((c.links ?? []) as any[]).filter((l) => l.approved && l.url);
    const shopLinks = [
        ...shops.filter((sh) => sh.confidence === 'direct').map((sh) => ({ url: sh.url, label: shopName(sh), sponsored: true })),
        ...approvedLinks
            .filter((l) => l.kind === 'vendor' && !/amazon\.|aliexpress\.|youtube\.com|youtu\.be/i.test(l.url))
            .map((l) => ({ url: withAffiliate(l.url), label: l.label || vendorName(l.url), sponsored: true })),
    ].filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i);
    const linkGroups: LinkGroup[] = [
        { title: 'Shops', links: shopLinks },
        {
            title: 'Official',
            // Only what is filled in on this console. No fallback to the brand's website
            // (owner, 2026-12-08); that lives on the brand page.
            links: [
                officialPage && { url: officialPage, label: 'Official page', kind: 'official' as const },
                archivedOfficial && { url: archivedOfficial, label: 'Official page, archived (Wayback Machine)', kind: 'archived' as const },
            ].filter(Boolean) as LinkGroup['links'],
        },
        {
            title: 'Reviews',
            links: approvedLinks
                .filter((l) => l.kind === 'video_review' || l.kind === 'written_review')
                .sort((x, y) => (x.sort_order ?? 0) - (y.sort_order ?? 0))
                // "Channel · video title" (owner, 2026-12-08); the title is left out when unknown.
                .map((l) => ({ url: l.url, label: [l.label || vendorName(l.url), l.title || (l.kind === 'video_review' ? 'video' : 'written')].join(' · ') })),
        },
    ];

    /* Sticky bar appears once the top has scrolled away. */
    const { ref: barRef, past } = useScrollRoot(560);

    const nameBlock = (
        <>
            {brand && (brandSlug ? (
                <Link href={`/fabricators/${brandSlug}`} className="inline-flex items-baseline font-mono text-ds-label text-fg-secondary hover:text-fg transition-colors">
                    {brand}
                </Link>
            ) : <div className="font-mono text-ds-label text-fg-secondary">{brand}</div>)}
            <h1 className="mt-3 font-pixel text-ds-display-sm md:text-ds-display text-fg leading-tight break-words">
                <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">{c.name}</span><span aria-hidden="true" className="ds-cursor text-page-2">_</span>
            </h1>
            {meta && <p className="mt-3 font-mono text-ds-label text-fg-muted">{meta}</p>}
        </>
    );

    return (
        <div data-page="vault" className="w-full bg-surface-page text-fg pb-24">
            <div ref={barRef} />

            {/* Sticky bar */}
            <div
                aria-hidden={!past}
                className={`sticky top-0 z-30 bg-surface-page border-b border-line transition-[opacity,transform] duration-200 motion-reduce:transition-none ${
                    past ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full pointer-events-none'
                }`}
            >
                <div className="max-w-[1064px] mx-auto px-4 md:px-8 h-14 flex items-center gap-3">
                    {shots[0] ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={shots[0].url} alt="" className="h-9 w-9 shrink-0 border border-line bg-surface-raised object-contain p-0.5" />
                    ) : null}
                    <div className="min-w-0">
                        <div className="text-ds-label text-fg truncate">{c.name}</div>
                        {variants.length > 1 && <div className="font-mono text-ds-caption text-fg-muted truncate">{variantLabel(variant?.variant_name)}</div>}
                    </div>
                    <div className="ml-auto flex items-center gap-3 shrink-0">
                        {price && <span className="hidden sm:inline font-mono text-ds-label text-fg tabular-nums">${price}</span>}
                        <ShopButtons shops={shops} placement="console_sticky" product={c.name} price={price} size="sm" label="short" className="!gap-1.5" />
                    </div>
                </div>
            </div>

            <div className="max-w-[1064px] mx-auto px-4 md:px-8 -mt-14">
                {/* 1. Breadcrumb + share */}
                <div className="pt-6 mb-6 md:mb-8 flex items-center justify-between gap-4">
                    <nav aria-label="Breadcrumb" className="min-w-0">
                        <ol className="flex items-center gap-1.5 font-mono text-ds-caption overflow-hidden">
                            <li className="shrink-0"><Link href="/consoles" className="text-fg-muted hover:text-fg transition-colors">Vault</Link></li>
                            {brand && brandSlug && (
                                <li className="flex items-center gap-1.5 shrink-0">
                                    <span className="text-fg-muted" aria-hidden="true">&rsaquo;</span>
                                    <Link href={`/fabricators/${brandSlug}`} className="text-fg-muted hover:text-fg transition-colors">{brand}</Link>
                                </li>
                            )}
                            <li className="hidden sm:flex items-center gap-1.5 min-w-0" aria-current="page">
                                <span className="text-fg-muted" aria-hidden="true">&rsaquo;</span>
                                <span className="text-fg truncate">{c.name}</span>
                            </li>
                        </ol>
                    </nav>
                    {/* Share: a picture of this console (current configuration) plus the link. */}
                    <ShareImageButton
                        className="shrink-0 inline-flex items-center gap-1.5 font-mono text-ds-caption text-fg-muted hover:text-fg transition-colors"
                        drawKey={variantId}
                        draw={() => renderConsoleCard({
                            name: c.name,
                            brand,
                            meta,
                            config: variants.length > 1 && variantId !== defaultId ? variantLabel(variant?.variant_name) : null,
                            price,
                            score,
                            // The pixel-art cover, not the gallery photos (owner, 2026-12-01).
                            image: variant?.image_url || c.image_url || (variants.find((v) => v.is_default) ?? variants[0])?.image_url || null,
                            specs: keySpecs,
                            path: `/consoles/${c.slug}`,
                        })}
                        filename={`${c.slug}.png`}
                        title="Share this handheld"
                        shareText={`${[brand, c.name].filter(Boolean).join(' ')} on The Retro Circuit:`}
                        alt={`${c.name}: photo, price, Circuit Score and key specs`}
                    />
                </div>

                {/* 2-5. The top. Phones: name, photo, buy box, one column. Desktop: photo on the
                    left; name and buy box on the right. Key specs run full width below. */}
                <div className="mb-6 md:mb-8 text-center">{nameBlock}</div>
                <div className="lg:grid lg:grid-cols-2 lg:gap-8 lg:items-stretch">
                    {/* On desktop the photo stretches to the buy box's height, so no gap opens under it. */}
                    <div className="mx-auto w-full max-w-[420px] lg:max-w-none lg:flex">
                        <Photo shots={shots} name={c.name} pixel={pixelFallback} kind={c.device_category} className="lg:aspect-auto lg:min-h-[320px] lg:h-full" />
                    </div>

                    <div className="mt-6 lg:mt-0">
                    {/* Buy box */}
                    <div className="border border-line bg-surface-card text-left">
                        {variants.length > 1 && (
                            <div className="px-4 py-4 border-b border-line">
                                <Dropdown
                                    label={`Configuration · ${variants.length} options`}
                                    value={variantId}
                                    onChange={chooseVariant}
                                    options={variants.map((v) => {
                                        const p = priceOf(v as Merged);
                                        return { value: v.id, label: `${variantLabel(v.variant_name)}${p ? ` · $${p}` : ''}` };
                                    })}
                                />
                            </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2">
                            <div className="px-4 py-4 border-b sm:border-r border-line">
                                <div className="font-mono text-ds-caption text-fg-muted" title="What it cost when it came out. Shops may charge more or less today.">Launch price</div>
                                <div className="mt-2 text-ds-number text-fg leading-none tabular-nums">{price ? `$${price}` : 'Not known'}</div>
                                <div className="mt-3 font-mono text-ds-caption text-fg-muted">
                                    {priceBand !== null
                                        ? <>{BAND_LABELS[priceBand]} for its tier{tierStats?.medianPrice ? <> · median ${tierStats.medianPrice}</> : null}</>
                                        : price ? 'Too few devices in its tier to compare' : 'No price recorded yet'}
                                </div>
                                {price && <div className="mt-1 font-mono text-ds-caption text-fg-muted">Today’s price may differ</div>}
                            </div>
                            <div className="px-4 py-4 border-b border-line">
                                <div className="flex items-baseline justify-between gap-2">
                                    <span className="font-mono text-ds-caption text-fg-muted">Circuit Score</span>
                                    <Link
                                        href={`/news/${CIRCUIT_SCORE_ARTICLE}`}
                                        aria-label="How the Circuit Score works"
                                        title="How the Circuit Score works"
                                        className="-m-1.5 p-1.5 text-fg-muted hover:text-fg transition-colors"
                                    >
                                        <Info size={16} aria-hidden="true" />
                                    </Link>
                                </div>
                                {score ? (
                                    <>
                                        <div className="mt-2 flex items-baseline gap-2">
                                            <span className="text-ds-number text-violet-400 leading-none tabular-nums">{score.score}</span>
                                            <span className="font-mono text-ds-caption text-fg-muted">/ 100</span>
                                        </div>
                                        <div className="flex h-2 mt-3 border border-line" role="img" aria-label={`Reach ${score.parts.reach}, Polish ${score.parts.polish}, Feel ${score.parts.feel}`}>
                                            <span className="bg-violet-500" style={{ width: `${score.parts.reach}%` }} />
                                            <span className="bg-cyan-400" style={{ width: `${score.parts.polish}%` }} />
                                            <span className="bg-emerald-400" style={{ width: `${score.parts.feel}%` }} />
                                        </div>
                                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 font-mono text-ds-caption text-fg-muted">
                                            <span><i className="inline-block w-2 h-2 mr-1.5 bg-violet-500" />Reach {score.parts.reach}</span>
                                            <span><i className="inline-block w-2 h-2 mr-1.5 bg-cyan-400" />Polish {score.parts.polish}</span>
                                            {score.feel !== null
                                                ? <span><i className="inline-block w-2 h-2 mr-1.5 bg-emerald-400" />Feel {score.parts.feel}</span>
                                                : <span>Feel not scored yet</span>}
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="mt-2 text-ds-heading text-fg-muted leading-none">Untested</div>
                                        <div className="mt-3 font-mono text-ds-caption text-fg-muted">No emulation results yet</div>
                                    </>
                                )}
                            </div>
                            <div className="px-4 py-4 sm:col-span-2 flex flex-col gap-2">
                                <div className="flex flex-col sm:flex-row gap-2 [&>*]:flex-1">
                                    <Link href={compareUrl} className="flex items-center justify-center px-4 py-3 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label transition-colors">
                                        Compare in VS Mode
                                    </Link>
                                    {discontinued && (
                                        <div className="flex items-center justify-center px-4 py-3 border border-dashed border-line-strong text-fg-muted font-mono text-ds-label">Discontinued</div>
                                    )}
                                </div>
                                <ShopButtons shops={shops} placement="console_buy" product={c.name} price={price} />
                            </div>
                        </div>
                    </div>
                    {shops.length > 0 && <AffiliateDisclosure compact className="mt-3 text-left" />}
                    <AwardBadges awards={awards} className="mt-6" />
                    {/* Under the affiliate line, in the space beside the photo. */}
                    <CheckedBit checkedAt={(c as any).checked_at} className="mt-6" />
                    {discontinued && playToday && <PlayTodayBox pick={playToday} className="mt-6" />}
                    {discontinued && !playToday && successor && (
                        <Link href={`/consoles/${successor.slug}`} className="mt-3 flex items-center justify-between gap-3 border border-line px-4 py-3 text-left hover:border-fg-muted hover:bg-surface-raised transition-colors">
                            <span className="min-w-0">
                                <span className="block font-mono text-ds-caption text-fg-muted mb-1">Current model</span>
                                <span className="block font-mono text-ds-label text-fg truncate">{successor.name}</span>
                            </span>
                            <span className="font-mono text-ds-caption text-fg shrink-0">View &rarr;</span>
                        </Link>
                    )}
                    </div>
                </div>

                    {/* Key specs: cells carry their own border, so a short last row leaves no empty box */}
                    {keySpecs.length > 0 && (
                        <dl
                            className="mt-6 grid grid-cols-2 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))] pl-px pt-px text-left"
                            style={{ ['--n' as string]: keySpecs.length } as React.CSSProperties}
                        >
                            {keySpecs.map(([k, v, sub], idx) => (
                                <div key={k} className={`-ml-px -mt-px px-4 py-3 border border-line border-t-2 ${KEY_ACCENT[k] ?? ''} bg-surface-card min-w-0 ${keySpecs.length % 2 === 1 && idx === keySpecs.length - 1 ? 'col-span-2 md:col-span-1' : ''}`}>
                                    <dt className="font-mono text-ds-caption text-fg-muted">
                                        {k}
                                        {k === 'Chip' && chipTier && <span title={chipTier.meaning}> · {chipTier.label}</span>}
                                    </dt>
                                    <dd className="mt-1 text-ds-body font-semibold text-fg truncate" title={v ?? undefined}>
                                        {KEY_HREF[k]?.[0] ? <Link href={KEY_HREF[k][0]!} className="underline decoration-line underline-offset-4 hover:decoration-fg">{v}</Link> : v}
                                    </dd>
                                    {sub && (
                                        <dd className="font-mono text-ds-caption text-fg-muted truncate" title={sub}>
                                            {KEY_HREF[k]?.[1] ? <Link href={KEY_HREF[k][1]!} className="hover:text-fg underline decoration-line underline-offset-4">{sub}</Link> : sub}
                                        </dd>
                                    )}
                                </div>
                            ))}
                        </dl>
                    )}

                {/* About, above playability. The full text is always in the page (Google reads it);
                    only its height is clipped until "Read more". */}
                {c.description && (
                    <section className="mt-14" aria-labelledby="about">
                        <H2 id="about">About</H2>
                        <ClampText text={c.description} className="max-w-[72ch] text-ds-body text-fg-secondary leading-relaxed whitespace-pre-line" />
                    </section>
                )}

                {/* Pros and cons: two boxes sharing a border, stacked on phones. */}
                {(prosCons.pros.length > 0 || prosCons.cons.length > 0) && (
                    <section className="mt-14" aria-labelledby="pros-cons">
                        <H2 id="pros-cons">Pros and cons</H2>
                        <div className="grid md:grid-cols-2 pl-px pt-px">
                            {([['Pros', prosCons.pros, Plus, 'text-status-success'], ['Cons', prosCons.cons, Minus, 'text-status-error']] as const).map(([label, items, Icon, tone]) => (
                                <div key={label} className="-ml-px -mt-px bg-surface-card border border-line p-5">
                                    <h3 className="font-mono text-ds-label text-fg-muted mb-3">{label}</h3>
                                    {items.length > 0 ? (
                                        <ul className="space-y-2.5">
                                            {items.map((t) => (
                                                <li key={t} className="flex gap-3 text-ds-body text-fg">
                                                    <Icon size={16} strokeWidth={2} className={`mt-1 shrink-0 ${tone}`} aria-hidden />
                                                    <span>{t}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-ds-body text-fg-muted">Nothing stands out.</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* 6. Playability, compact, then the specs underneath: both on the page at once. */}
                {/* Original and FPGA hardware plays its own games, so emulation is beside the point:
                    without grades the section is left out rather than shown empty. */}
                {(hasGrades || !NATIVE_KINDS.has(String(c.device_category ?? ''))) && (
                <section id="playability" className="mt-12 scroll-mt-24" aria-labelledby="playability-title">
                    <H2 id="playability-title">Playability</H2>
                    {hasGrades ? <PlayabilityChips profile={profile} /> : <p className="text-ds-body text-fg-muted">No emulation results recorded yet.</p>}
                </section>
                )}

                <section id="specs" className="mt-12 scroll-mt-24" aria-labelledby="specs-title">
                    <H2
                        id="specs-title"
                        aside={variants.length > 1 ? (
                            <Dropdown
                                inline
                                label="Configuration"
                                value={variantId}
                                onChange={chooseVariant}
                                options={variants.map((v) => ({ value: v.id, label: variantLabel(v.variant_name) }))}
                                className="w-full sm:w-auto sm:min-w-[260px]"
                            />
                        ) : undefined}
                    >
                        Specs
                    </H2>
                    <TechnicalReference mergedSpecs={specs as any} />
                </section>


                {/* Links: shops, official pages, reviews. Plain links only (owner, 2026-12-07). */}
                <ConsoleLinksSection groups={linkGroups} product={c.name} price={price} className="mt-12" />

                {/* 7. Suggest a fix */}
                <div id="suggest-fix" className="scroll-mt-24" />
                <SuggestFix
                    className="mt-12"
                    targetType="console"
                    targetId={c.id}
                    targetSlug={c.slug}
                    targetName={brand ? `${brand} ${c.name}` : c.name}
                    variantName={variants.length > 1 ? variantLabel(variant?.variant_name) : null}
                />

                {/* 8. Similar handhelds */}
                {similar.length > 0 && (
                    <section className="mt-16 border-t border-line pt-10" aria-labelledby="similar">
                        <H2 id="similar">Similar handhelds</H2>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                            {similar.map((d) => <DeviceCard key={d.slug} d={d} />)}
                        </div>
                    </section>
                )}

            </div>
        </div>
    );
}
