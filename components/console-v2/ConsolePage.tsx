'use client';

import SuggestFix from '../ds/SuggestFix';
import { useEffect, useMemo, useRef, useState, type FC } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { ChevronLeft, ChevronRight, Info, Plus, Minus } from 'lucide-react';
import { CIRCUIT_SCORE_ARTICLE } from '../../lib/articles/slugs';
import type { ConsoleDetails, ConsoleVariant } from '../../lib/types';
import type { CatalogueStats } from '../../app/actions/scoring';
import { buildProsCons, type SpecPools } from '../../lib/scoring/pros-cons';
import { pickBuyTarget, getBuyUrl, vendorName } from '../../lib/affiliate';
import { circuitScore, percentileOf, bandOf, BAND_LABELS, MIN_POPULATION_FOR_RANK } from '../../lib/scoring/circuit-score';
import { variantLabel } from '../../lib/variants/label';
import { useScrollRoot } from '../../lib/hooks/useScrollRoot';
import { Dropdown, ClampText } from '../ds';
import ShareImageButton from '../share/ShareImageButton';
import { renderConsoleCard } from '../../lib/share/console-card';
import DeviceCard, { type CardDevice } from '../browse-v2/DeviceCard';
import PlayabilityTiers from '../console/swiss/PlayabilityTiers';
import TechnicalReference from '../console/swiss/TechnicalReference';
import AffiliateDisclosure from '../console/swiss/AffiliateDisclosure';

/* The console page, rebuilt on the design system (agreed outline, 2026-11-29):
 *   breadcrumb + share · brand, name, one line · photo · buy box · six key specs
 *   · About · tabs (Playability, Specs) · Similar handhelds. Other shops sit under Buy.
 * plus a bar that sticks once the top scrolls away. Phones use the same order. */

export interface Shot { id: string; url: string; alt_text: string | null }

interface Props {
    console: ConsoleDetails;
    shots: Shot[];
    pixelFallback: boolean;
    catalogueStats?: CatalogueStats;
    similar: CardDevice[];
    successor?: { name: string; slug: string } | null;
    /** Price, battery and weight across published emulation handhelds, for the pros and cons. */
    specPools?: SpecPools;
}

type Merged = Record<string, any>;

const OS_LABEL: Record<string, string> = {
    android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS', proprietary: 'Own OS', other: 'Other OS',
};
const CATEGORY_LABEL: Record<string, string> = { emulation: 'Emulation', pc_gaming: 'PC gaming', fpga: 'FPGA', legacy: 'Classic' };
const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1).toLowerCase();
const priceOf = (v?: Merged | null): number | null => {
    const p = v?.price_avg_usd ?? v?.price_launch_usd ?? null;
    return typeof p === 'number' && p > 0 ? p : null;
};

/* ---------- Photo: arrows, position bars and swipe when there is more than one ---------- */
const Photo: FC<{ shots: Shot[]; name: string; pixel: boolean; className?: string }> = ({ shots, name, pixel, className = '' }) => {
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

export default function ConsolePage({ console: c, shots, pixelFallback, catalogueStats, similar, successor, specPools }: Props) {
    const variants: ConsoleVariant[] = useMemo(() => c.variants ?? [], [c.variants]);
    const defaultId = (variants.find((v) => v.is_default) ?? variants[0])?.id ?? '';
    const [variantId, setVariantId] = useState(defaultId);
    const [tab, setTab] = useState<'playability' | 'specs'>('playability');

    // ?variant=<slug> picks a configuration; #specs opens that tab. Read after load so the
    // page stays static.
    useEffect(() => {
        const slug = new URLSearchParams(window.location.search).get('variant');
        const hit = slug ? variants.find((v) => (v as any).slug === slug) : null;
        if (hit) setVariantId(hit.id);
        if (window.location.hash === '#specs') setTab('specs');
    }, [variants]);

    const variant = variants.find((v) => v.id === variantId) ?? null;
    const specs: Merged = useMemo(() => ({ ...(c.specs || {}), ...(variant || {}) }), [c.specs, variant]);
    const profile = specs.emulation_profile || specs.emulation_profiles;

    const chooseVariant = (id: string) => {
        setVariantId(id);
        const v = variants.find((x) => x.id === id) as any;
        const url = new URL(window.location.href);
        if (v?.slug && id !== defaultId) url.searchParams.set('variant', v.slug); else url.searchParams.delete('variant');
        history.replaceState(null, '', url.toString());
    };
    const chooseTab = (t: 'playability' | 'specs') => {
        setTab(t);
        history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${t}`);
    };

    /* Pros and cons. Hand-written ones on the console win, side by side; the rest come
       from the specs of the configuration on screen. */
    const prosCons = useMemo(() => {
        const input = Array.isArray(specs.variant_input_profile) ? specs.variant_input_profile[0] : specs.variant_input_profile;
        const auto = buildProsCons({ variant: specs as any, profile, input, pools: specPools, deviceCategory: c.device_category });
        const own = (xs: unknown) => (Array.isArray(xs) ? xs.filter((x) => typeof x === 'string' && x.trim()) as string[] : []);
        const ownPros = own((c as any).pros);
        const ownCons = own((c as any).cons);
        return {
            pros: ownPros.length ? ownPros : auto.pros,
            cons: ownCons.length ? ownCons : auto.cons,
            written: ownPros.length > 0 || ownCons.length > 0,
        };
    }, [specs, profile, specPools, c]);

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
        : (specs.os ? String(specs.os) : null);
    const meta = [
        CATEGORY_LABEL[String(c.device_category ?? '')] ?? null,
        c.form_factor ? cap(String(c.form_factor)) : null,
        year,
    ].filter(Boolean).join(' · ');

    const dims = [specs.width_mm, specs.height_mm, specs.depth_mm].every(Boolean)
        ? `${specs.width_mm} × ${specs.height_mm} × ${specs.depth_mm} mm` : null;
    const ram = specs.ram_mb ? (specs.ram_mb >= 1024 ? `${parseFloat((specs.ram_mb / 1024).toFixed(1))} GB` : `${specs.ram_mb} MB`) : null;
    const keySpecs = ([
        ['Chip', specs.soc_name || specs.soc || specs.cpu_model || null, os || specs.soc_vendor || null],
        ['Screen', specs.screen_size_inch ? `${specs.screen_size_inch}"` : null, specs.display_type || null],
        ['Resolution', specs.screen_resolution_x && specs.screen_resolution_y ? `${specs.screen_resolution_x} × ${specs.screen_resolution_y}` : null, null],
        ['Memory', ram, specs.storage_gb ? `${specs.storage_gb} GB storage` : null],
        ['Battery', specs.battery_capacity_mah ? `${specs.battery_capacity_mah} mAh` : specs.battery_capacity_wh ? `${specs.battery_capacity_wh} Wh` : null, null],
        ['Weight', specs.weight_g ? `${Math.round(Number(specs.weight_g))} g` : null, dims],
    ] as [string, string | null, string | null][]).filter(([, v]) => v);
    const KEY_ACCENT: Record<string, string> = {
        Chip: 'border-t-violet-500', Screen: 'border-t-cyan-400', Resolution: 'border-t-cyan-400',
        Memory: 'border-t-blue-400', Battery: 'border-t-emerald-400', Weight: 'border-t-pink-400',
    };

    const discontinued = (c as any).release_status === 'discontinued';
    const buy = discontinued ? null : pickBuyTarget({
        asin: variant?.amazon_asin, name: c.name, manufacturer: brand, links: (c as any).links,
    });
    const compareUrl = `/arena/${c.slug}${(variant as any)?.slug ? `-${(variant as any).slug}` : ''}-vs-select`;
    /* Other approved shops, shown under Buy. Amazon is rebuilt through getBuyUrl so the
     * affiliate tag applies; the one already behind the Buy button is skipped. */
    const shops = (c.links ?? [])
        .filter((l: any) => l.approved && l.kind === 'vendor' && l.url)
        .map((l: any) => ({
            url: /amazon\./i.test(l.url) ? (getBuyUrl({ name: c.name, manufacturer: brand }) ?? l.url) : l.url,
            label: vendorName(l.url),
        }))
        .filter((l, i, all) => l.url !== buy?.url && all.findIndex((x) => x.label === l.label) === i);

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

    const buyButton = (compact = false) => buy && (
        <a
            href={buy.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            data-placement={compact ? 'console_sticky' : 'console_buy'}
            data-product={c.name}
            className={`flex items-center justify-center font-mono transition-colors ${compact ? 'px-3 h-9 text-ds-caption' : 'px-4 py-3 text-ds-label'} ${
                buy.confidence === 'direct'
                    ? (compact ? 'bg-fg text-surface-page hover:bg-fg-secondary' : 'border border-fg-muted text-fg hover:bg-fg hover:text-surface-page')
                    : 'border border-dashed border-line-strong text-fg-secondary hover:border-fg hover:text-fg'
            }`}
        >
            {buy.confidence === 'direct' ? `Buy on ${buy.vendor}` : `Search ${buy.vendor}`}
        </a>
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
                        {price && <span className="font-mono text-ds-label text-fg tabular-nums">${price}</span>}
                        {buyButton(true)}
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
                        <Photo shots={shots} name={c.name} pixel={pixelFallback} className="lg:aspect-auto lg:min-h-[320px] lg:h-full" />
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
                                <div className="font-mono text-ds-caption text-fg-muted">Price</div>
                                <div className="mt-2 text-ds-number text-fg leading-none tabular-nums">{price ? `$${price}` : 'Not known'}</div>
                                <div className="mt-3 font-mono text-ds-caption text-fg-muted">
                                    {priceBand !== null
                                        ? <>{BAND_LABELS[priceBand]} for its tier{tierStats?.medianPrice ? <> · median ${tierStats.medianPrice}</> : null}</>
                                        : price ? 'Too few devices in its tier to compare' : 'No price recorded yet'}
                                </div>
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
                            <div className="px-4 py-4 sm:col-span-2 flex flex-col sm:flex-row gap-2 [&>*]:flex-1">
                                <Link href={compareUrl} className="flex items-center justify-center px-4 py-3 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label transition-colors">
                                    Compare in VS Mode
                                </Link>
                                {buyButton()}
                                {discontinued && (
                                    <div className="flex items-center justify-center px-4 py-3 border border-dashed border-line-strong text-fg-muted font-mono text-ds-label">Discontinued</div>
                                )}
                            </div>
                        </div>
                    </div>
                    {shops.length > 0 && (
                        <p className="mt-3 font-mono text-ds-caption text-fg-muted text-left">
                            Also at:{' '}
                            {shops.map((sh, i) => (
                                <span key={sh.url}>
                                    {i > 0 && ', '}
                                    <a href={sh.url} target="_blank" rel="noopener noreferrer sponsored nofollow" data-placement="console_also_at" data-product={c.name} className="text-fg-secondary underline underline-offset-2 hover:text-fg">{sh.label}</a>
                                </span>
                            ))}
                        </p>
                    )}
                    {buy && <AffiliateDisclosure compact className="mt-2 text-left" />}
                    {discontinued && successor && (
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
                                    <dt className="font-mono text-ds-caption text-fg-muted">{k}</dt>
                                    <dd className="mt-1 text-ds-body font-semibold text-fg truncate" title={v ?? undefined}>{v}</dd>
                                    {sub && <dd className="font-mono text-ds-caption text-fg-muted truncate" title={sub}>{sub}</dd>}
                                </div>
                            ))}
                        </dl>
                    )}

                {/* About, above the tabs. The full text is always in the page (Google reads it);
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
                        <H2 id="pros-cons" aside={prosCons.written ? null : 'From the specs'}>Pros and cons</H2>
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

                {/* 6. Tabs */}
                <div className="mt-12">
                    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line">
                    <div role="tablist" aria-label="Console details" className="flex gap-1">
                        {([['playability', 'Playability'], ['specs', 'Specs']] as const).map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                role="tab"
                                id={`tab-${id}`}
                                aria-selected={tab === id}
                                aria-controls={`panel-${id}`}
                                onClick={() => chooseTab(id)}
                                className={`px-4 py-3.5 -mb-px font-mono text-ds-label border-b-2 transition-colors ${
                                    tab === id ? 'text-fg border-violet-500' : 'text-fg-muted border-transparent hover:text-fg'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                    {/* Which configuration the specs describe: a small picker on the tab row, Specs tab only. */}
                    {tab === 'specs' && variants.length > 1 && (
                        <Dropdown
                            inline
                            label="Configuration"
                            value={variantId}
                            onChange={chooseVariant}
                            options={variants.map((v) => ({ value: v.id, label: variantLabel(v.variant_name) }))}
                            className="pb-2 w-full sm:w-auto sm:min-w-[260px]"
                        />
                    )}
                    </div>
                    <section id="panel-playability" role="tabpanel" aria-labelledby="tab-playability" hidden={tab !== 'playability'} className="pt-8">
                        {profile ? <PlayabilityTiers profile={profile} footnote={false} /> : <p className="text-ds-body text-fg-muted">No emulation results recorded yet.</p>}
                    </section>
                    <section id="panel-specs" role="tabpanel" aria-labelledby="tab-specs" hidden={tab !== 'specs'} className="pt-8">
                        <TechnicalReference mergedSpecs={specs as any} />
                    </section>
                </div>


                {/* 7. Suggest a fix */}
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
