'use client';

/* The console page, redesigned to be easy to read (owner, Dec 2026):
 *
 *   coloured top (name, photo, about, score, award, mascot) · versions, price and shops
 *   · a bar that follows you · What it plays · Our score · Specs · Reviews · Similar.
 *
 * It has its own look, set by `data-look="console"` and the kind of console in `data-kind`
 * (console-page.css), in place of the site's page colours and pixel titles. This file works
 * out the facts for the chosen version; each part of the page is its own file. */

import './console-page.css';
import { useEffect, useMemo, useState } from 'react';
import { atkinson } from '../../app/fonts/read';
import type { AwardBadge } from '../../lib/awards/badges';
import type { ConsoleDetails, ConsoleVariant } from '../../lib/types';
import { pickShops, vendorName, withAffiliate } from '../../lib/affiliate';
import { chipOf, tierRank } from '../../lib/chips/tier';
import type { ConsolePageData, SimilarRow } from '../../lib/consoles/page-data';
import { chipName, specSheet } from '../../lib/consoles/spec-sheet';
import { versionCards } from '../../lib/consoles/versions';
import { defaultVariantOf, unwrapRelation } from '../../lib/normalize';
import { circuitScore } from '../../lib/scoring/circuit-score';
import { renderConsoleCard } from '../../lib/share/console-card';
import { storageLabel } from '../../lib/utils/storage';
import { variantLabel } from '../../lib/variants/label';
import SuggestFix from '../ds/SuggestFix';
import ShareImageButton from '../share/ShareImageButton';
import Link from '../ui/HoverPrefetchLink';
import BuyArea, { money, type ExtraShop } from './BuyArea';
import CheckedBit from './CheckedBit';
import { KINDS, kindOf } from './kind';
import PageBar, { type PageLink } from './PageBar';
import PlaysSection, { hasGrades } from './PlaysSection';
import PlayTodayBox from './PlayTodayBox';
import ReviewsSection, { type Review } from './ReviewsSection';
import ScoreSection from './ScoreSection';
import { COLUMN } from './Section';
import SimilarSection from './SimilarSection';
import SpecSheet from './SpecSheet';
import TopArea, { type OfficialLink } from './TopArea';

interface Props extends ConsolePageData {
    console: ConsoleDetails;
    /** Awards this console won (lib/awards/badges.ts). */
    awards?: AwardBadge[];
}

type Row = Record<string, any>;

const OS_LABEL: Record<string, string> = {
    android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS', proprietary: 'Own OS', other: 'Other OS',
};
const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1).toLowerCase();
const priceOf = (v: Row | null | undefined): number | null => {
    const p = Number(v?.price_launch_usd);
    return Number.isFinite(p) && p > 0 ? p : null;
};
const texts = (xs: unknown) => (Array.isArray(xs) ? xs.filter((x): x is string => typeof x === 'string' && !!x.trim()) : []);
const httpsOnly = (u: unknown) => (/^https:\/\/\S+$/.test(String(u ?? '')) ? String(u) : null);

/** The six facts on the share picture (lib/share/console-card.ts). */
function shareSpecs(v: Row): [string, string | null, string | null][] {
    const os = v.os_family ? [OS_LABEL[v.os_family] ?? cap(v.os_family), v.os_version].filter(Boolean).join(' ') : null;
    const dims = [v.width_mm, v.height_mm, v.depth_mm].every(Boolean) ? `${v.width_mm} × ${v.height_mm} × ${v.depth_mm} mm` : null;
    const ram = v.ram_mb ? (v.ram_mb >= 1024 ? `${parseFloat((v.ram_mb / 1024).toFixed(1))} GB` : `${v.ram_mb} MB`) : null;
    const storage = storageLabel(v.storage_mb);
    return ([
        ['Chip', v.soc_name || v.cpu_model || null, os || v.soc_vendor || null],
        ['Screen', v.screen_size_inch ? `${v.screen_size_inch}"` : null, v.display_type || null],
        ['Resolution', v.screen_resolution_x && v.screen_resolution_y ? `${v.screen_resolution_x} × ${v.screen_resolution_y}` : null, null],
        ['Memory', ram, storage ? `${storage} storage` : null],
        ['Battery', v.battery_capacity_mah ? `${v.battery_capacity_mah} mAh` : v.battery_capacity_wh ? `${v.battery_capacity_wh} Wh` : null, null],
        ['Weight', v.weight_g ? `${Math.round(Number(v.weight_g))} g` : null, dims],
    ] as [string, string | null, string | null][]).filter(([, x]) => x);
}

export default function ConsolePage({ console: c, shots, similar, successor, playToday, awards = [] }: Props) {
    const row = c as Row;
    const variants: ConsoleVariant[] = useMemo(() => c.variants ?? [], [c.variants]);
    const fallback = defaultVariantOf(variants) ?? null;
    const defaultId = fallback?.id ?? '';
    const [variantId, setVariantId] = useState(defaultId);

    // ?variant=<slug> picks a version. Read after load so the page stays static.
    useEffect(() => {
        const slug = new URLSearchParams(window.location.search).get('variant');
        const hit = slug ? variants.find((v) => (v as Row).slug === slug) : null;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the page is static, so the URL is read in the browser
        if (hit) setVariantId(hit.id);
    }, [variants]);

    const chooseVariant = (id: string) => {
        setVariantId(id);
        const v = variants.find((x) => x.id === id) as Row | undefined;
        const url = new URL(window.location.href);
        if (v?.slug && id !== defaultId) url.searchParams.set('variant', v.slug); else url.searchParams.delete('variant');
        history.replaceState(null, '', url.toString());
    };

    /* Facts of the chosen version */
    const variant = variants.find((v) => v.id === variantId) ?? fallback;
    const specs: Row = useMemo(() => ({ ...(c.specs || {}), ...(variant || {}) }), [c.specs, variant]);
    const profile = unwrapRelation<any>(specs.emulation_profile ?? specs.emulation_profiles);
    const versions = useMemo(() => (variants.length > 1 ? versionCards(c, variants) : { cards: [], note: null }), [c, variants]);
    const boxes = useMemo(() => specSheet(c, specs), [c, specs]);
    const priceUsd = priceOf(specs);
    const price = priceUsd ? money(priceUsd) : null;
    const score = circuitScore(profile, c.setup_ease_score, c.community_score);
    const pros = texts(row.pros), cons = texts(row.cons);
    const plays = hasGrades(profile);

    const brand = c.manufacturer?.name ?? null;
    const title = brand && !c.name.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${c.name}` : c.name;
    const kind = kindOf(c.device_category);
    const gone = row.release_status === 'discontinued';

    /* Links. Only approved rows of console_links show anywhere. */
    const links = ((c.links ?? []) as Row[]).filter((l) => l.approved && l.url);
    const shops = pickShops({
        asin: variant?.amazon_asin, condition: (variant as Row | null)?.amazon_condition, name: c.name, manufacturer: brand,
        links: row.links, discontinued: gone,
    });
    // Other shops picked by hand. A brand's own product page is saved as one of these on a few
    // consoles; it becomes the official page link when that field is empty.
    const others = links.filter((l) => l.kind === 'vendor' && !/amazon\.|aliexpress\.|youtube\.com|youtu\.be/i.test(l.url));
    const isOfficial = (l: Row) => /official|product page/i.test(String(l.label ?? ''));
    const ownPage = httpsOnly(row.official_url), archived = httpsOnly(c.archived_official_url);
    const saved = others.find((l) => isOfficial(l) && httpsOnly(l.url));
    const official: OfficialLink | null = ownPage ? { url: ownPage, label: 'Official page', kind: 'official' }
        : saved ? { url: withAffiliate(saved.url), label: 'Official page', kind: 'vendor' }
            : archived ? { url: archived, label: 'Old official page', kind: 'archived' } : null;
    const extraShops: ExtraShop[] = others
        .filter((l) => !isOfficial(l))
        .map((l) => ({ url: withAffiliate(l.url), label: l.label || vendorName(l.url) }))
        .filter((l) => !shops.some((s) => s.url === l.url));
    const reviews: Review[] = links
        .filter((l) => l.kind === 'video_review' || l.kind === 'written_review')
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((l) => ({ url: l.url, who: l.label || vendorName(l.url), title: l.title || null, video: l.kind === 'video_review' }));
    const compareUrl = `/arena/${c.slug}${(variant as Row | null)?.slug ? `-${(variant as Row).slug}` : ''}-vs-select`;

    const tier = chipOf(specs)?.tier ?? null;
    const self: SimilarRow = {
        slug: c.slug,
        name: title,
        photo: shots[0] ? { url: shots[0].url, meta: shots[0].meta } : null,
        price: priceUsd,
        screen: Number(specs.screen_size_inch) || null,
        chip: chipName(specs).name,
        tier: tierRank(tier) === null ? null : tier,
        score: score?.score ?? null,
    };

    const pageLinks: PageLink[] = [
        plays && { id: 'playability', label: 'What it plays', short: 'Plays' },
        (score || pros.length > 0 || cons.length > 0) && { id: 'score', label: score ? 'Our score' : 'Good and bad', short: score ? 'Score' : 'Good and bad' },
        { id: 'specs', label: 'Specs', short: 'Specs' },
        reviews.length > 0 && { id: 'reviews', label: 'Reviews', short: 'Reviews' },
        similar.length > 0 && { id: 'similar', label: 'Similar', short: 'Similar' },
    ].filter(Boolean) as PageLink[];

    const chosen = versions.cards.find((v) => v.id === variant?.id) ?? null;
    const year = specs.release_date ? String(specs.release_date).slice(0, 4) : null;

    const instead = !gone ? null : playToday ? <PlayTodayBox pick={playToday} /> : successor ? (
        <Link href={`/consoles/${successor.slug}`} className="block bg-surface-card px-5 py-5 lg:px-7 lg:py-6 text-fg group">
            <span className="block text-fg-secondary">{brand ? `The newest from ${brand}` : 'The newest model'}</span>
            <span className="block mt-1 text-[24px] leading-[1.3] font-bold group-hover:underline underline-offset-4">{successor.name}</span>
        </Link>
    ) : null;

    return (
        <div data-page="vault" data-look="console" data-kind={kind ?? undefined} className={`${atkinson.variable} relative w-full bg-surface-page text-fg font-read text-[18px] leading-[1.55] lg:leading-[1.6] tracking-normal`}>
            <TopArea
                title={title}
                brand={brand}
                brandSlug={c.manufacturer?.slug ?? null}
                shots={shots}
                about={c.description || null}
                official={official}
                product={c.name}
                score={score?.score ?? null}
                price={price}
                awards={awards}
                kind={kind}
                share={
                    // A picture of this console (the chosen version) plus the link.
                    <ShareImageButton
                        className="shrink-0 inline-flex items-center gap-2 min-h-[44px] text-band-soft underline underline-offset-4 decoration-1 hover:text-band-ink hover:decoration-2 [&>svg]:w-[18px] [&>svg]:h-[18px]"
                        drawKey={variantId}
                        draw={() => renderConsoleCard({
                            name: c.name,
                            brand: brand ?? undefined,
                            meta: [kind && KINDS[kind].label, c.form_factor && cap(String(c.form_factor)), year].filter(Boolean).join(' · '),
                            config: variants.length > 1 && variantId !== defaultId ? variantLabel(variant?.variant_name) : null,
                            price: priceUsd,
                            score,
                            // The pixel-art cover, not the gallery photos (owner, 2026-12-01).
                            image: variant?.image_url || c.image_url || fallback?.image_url || null,
                            specs: shareSpecs(specs),
                            path: `/consoles/${c.slug}`,
                        })}
                        filename={`${c.slug}.png`}
                        title="Share this handheld"
                        shareText={`${title} on The Retro Circuit:`}
                        alt={`${c.name}: photo, price, Circuit Score and key specs`}
                    />
                }
            />

            <BuyArea
                cards={versions.cards}
                note={versions.note}
                chosen={variant?.id ?? ''}
                onChoose={chooseVariant}
                price={price}
                priceUsd={priceUsd}
                shops={shops}
                extraShops={extraShops}
                product={c.name}
                compareUrl={compareUrl}
                gone={gone}
                instead={instead}
                checked={<CheckedBit checkedAt={row.checked_at} className="mt-3" />}
            />

            <PageBar
                links={pageLinks}
                shot={shots[0] ?? null}
                name={c.name}
                detail={gone ? 'No longer made' : price}
                version={gone ? null : chosen?.title ?? null}
                shops={shops}
                price={priceUsd}
            />

            {plays && <PlaysSection profile={profile} />}
            <ScoreSection score={score} pros={pros} cons={cons} />
            <SpecSheet boxes={boxes} />
            <ReviewsSection reviews={reviews} product={c.name} />
            <SimilarSection self={self} rows={similar} />

            <div id="suggest-fix" className={`${COLUMN} pt-3.5 pb-12 lg:pt-2 lg:pb-16 scroll-mt-24`}>
                <SuggestFix
                    look="line"
                    targetType="console"
                    targetId={c.id}
                    targetSlug={c.slug}
                    targetName={title}
                    variantName={variants.length > 1 ? variantLabel(variant?.variant_name) : null}
                />
            </div>
        </div>
    );
}
