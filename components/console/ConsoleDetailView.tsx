'use client';

import { useState, useEffect, type FC, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ConsoleDetails, ConsoleSpecs, ConsoleVariant } from '../../lib/types';
import { variantLabel } from '../../lib/variants/label';
import ConsoleHero from './swiss/ConsoleHero';
import type { CatalogueStats } from '../../app/actions/scoring';
import ConsoleTabs from './swiss/ConsoleTabs';
import PlayabilityTiers from './swiss/PlayabilityTiers';
import { pickBuyTarget } from '../../lib/affiliate';
import Section from './swiss/Section';
import VariantGuide from './swiss/VariantGuide';
import TierComparison from './swiss/TierComparison';
import { circuitScore, percentileOf } from '../../lib/scoring/circuit-score';
import PlayabilityMatrix from './PlayabilityMatrix';
import { getConsoleImage } from '../../lib/utils';

// Swiss Design Components
import SystemAnalysis from './swiss/SystemAnalysis';
import TechnicalReference from './swiss/TechnicalReference';
import SwissModal from './swiss/SwissModal';
import VariantComparisonTable from './swiss/VariantComparisonTable';
import SimilarConsoles from './swiss/SimilarConsoles';
import ConsoleLinks from './ConsoleLinks';

interface ConsoleDetailViewProps {
    /** Extra shots from console_images; empty until a console has a gallery. */
    galleryImages?: { id: string; url: string; alt_text: string | null; kind: string | null }[];
    /** Per-tier score and price distributions, for the standings. */
    catalogueStats?: CatalogueStats;
  consoleData: ConsoleDetails;
    /** Newest still-sold device from this brand, for discontinued pages. */
    successor?: { name: string; slug: string } | null;
}

// --- MAIN COMPONENT ---

const ConsoleDetailView: FC<ConsoleDetailViewProps> = ({ consoleData, galleryImages = [], catalogueStats, successor }) => {
    const router = useRouter();
    const searchParams = useSearchParams();
    
    const variants = useMemo(() => consoleData.variants || [], [consoleData.variants]);
    const hasVariants = variants.length > 0;

    // --- VARIANT LOGIC ---
    const getInitialVariantId = () => {
        const variantSlug = searchParams?.get('variant');
        if (variantSlug && hasVariants) {
            const variant = variants.find(v => v.slug === variantSlug);
            if (variant) return variant.id;
        }
        if (hasVariants) {
            const defaultVar = variants.find(v => v.is_default);
            return defaultVar ? defaultVar.id : variants[0].id;
        }
        return 'base';
    };

    const [selectedVariantId, setSelectedVariantId] = useState<string>(getInitialVariantId);
    
    type MergedSpecs = Partial<ConsoleSpecs> & Partial<ConsoleVariant>;
    const getMergedSpecs = useCallback((varId: string): MergedSpecs => {
        const baseSpecs = consoleData.specs || {};
        if (varId === 'base') return baseSpecs;
        const variant = variants.find(x => x.id === varId);
        if (!variant) return baseSpecs;
        return { ...baseSpecs, ...variant };
    }, [consoleData.specs, variants]);

    const [mergedSpecs, setMergedSpecs] = useState<MergedSpecs>(() => getMergedSpecs(getInitialVariantId()));

    // Modal State
    const [isVariantModalOpen, setIsVariantModalOpen] = useState(false);
    const [isEmulationModalOpen, setIsEmulationModalOpen] = useState(false);

    useEffect(() => {
        const variantSlug = searchParams?.get('variant');
        if (variantSlug && hasVariants) {
            const variant = variants.find(v => v.slug === variantSlug);
            if (variant) setSelectedVariantId(variant.id);
        }
    }, [searchParams, variants, hasVariants]);

    useEffect(() => {
        setMergedSpecs(getMergedSpecs(selectedVariantId));
    }, [selectedVariantId, getMergedSpecs]);

    const handleVariantChange = (id: string) => {
        setSelectedVariantId(id);
        const params = new URLSearchParams(searchParams?.toString());
        if (id === 'base') {
            params.delete('variant');
        } else {
            const v = variants.find(v => v.id === id);
            if (v?.slug) params.set('variant', v.slug);
        }
        router.replace(`?${params.toString()}`, { scroll: false });
    };

    const currentVariant = variants.find(v => v.id === selectedVariantId);
    const currentImage = getConsoleImage({ console: consoleData, variant: currentVariant });

    // The carousel is real photographs only. `currentImage` is the pixel-art cover — an
    // identity mark rather than a picture of the device — so it renders as an icon beside
    // the name instead of as a slide.
    //
    // Almost no console has photos yet, so when there are none the pixel art still fills
    // the hero as a single static image; otherwise those pages would read "NO SIGNAL".
    const heroShots = galleryImages.length
        ? galleryImages
        : currentImage
          ? [{ id: 'cover', url: currentImage, alt_text: consoleData.name, kind: 'cover' }]
          : [];
    const isPixelFallback = galleryImages.length === 0 && !!currentImage;
    const [heroIndex, setHeroIndex] = useState(0);

    const emulationProfile = mergedSpecs.emulation_profile || (mergedSpecs as any).emulation_profiles;

    const compareUrl = `/arena/${consoleData.slug}${currentVariant?.slug ? `-${currentVariant.slug}` : ''}-vs-select`;

    const [shareCopied, setShareCopied] = useState(false);
    const handleShare = () => {
        navigator.clipboard?.writeText(window.location.href).then(() => {
            setShareCopied(true);
            setTimeout(() => setShareCopied(false), 1600);
        }).catch(() => {});
    };

    const TABS = [
        ...(variants.length > 1 ? [{ id: 'configurations', label: 'Configurations' }] : []),
        { id: 'playability', label: 'Playability' },
        { id: 'tech', label: 'Specs' },
    ];
    const [activeTab, setActiveTab] = useState<string>(TABS[0].id);
    // Open the tab named in the URL (#tech, #about), so shared links land on it.
    useEffect(() => {
        const h = window.location.hash.slice(1);
        if (h && TABS.some(t => t.id === h)) setActiveTab(h);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Recomputed here so the comparison strip can stand on its own; the hero does the
    // same arithmetic for its cards. Both read the one formula in lib/scoring.
    const heroScore = circuitScore(
        emulationProfile,
        consoleData.setup_ease_score,
        consoleData.community_score,
    );
    const heroTierStats = heroScore && catalogueStats ? catalogueStats[heroScore.reach] : undefined;
    const heroPrice = currentVariant?.price_avg_usd ?? currentVariant?.price_launch_usd ?? null;
    const stickyBuy = pickBuyTarget({
        asin: currentVariant?.amazon_asin,
        name: consoleData.name,
        manufacturer: consoleData.manufacturer?.name,
        links: consoleData.links,
    });

    return (
        <div data-page="vault" className="w-full min-h-screen bg-surface-page text-fg pb-20">

             {/* FOLD: the device, the price, the tier, the two actions. */}
             <ConsoleHero
                consoleData={consoleData}
                specs={mergedSpecs}
                variant={currentVariant}
                variants={variants}
                onVariant={handleVariantChange}
                profile={emulationProfile}
                shots={heroShots}
                heroIndex={heroIndex}
                onHeroIndex={setHeroIndex}
                isPixelFallback={isPixelFallback}
                compareUrl={compareUrl}
                onShare={handleShare}
                shareCopied={shareCopied}
                catalogueStats={catalogueStats}
                successor={successor}
             />

             <div>
             <ConsoleTabs
                tabs={TABS}
                active={activeTab}
                onSelect={setActiveTab}
                device={{
                    name: consoleData.name,
                    imageUrl: heroShots[0]?.url ?? consoleData.image_url ?? null,
                    brand: consoleData.manufacturer?.name,
                    variantName: variants.length > 1 ? variantLabel(currentVariant?.variant_name) : null,
                    price: heroPrice ? Number(heroPrice) : null,
                    buyUrl: stickyBuy?.url,
                    buyLabel: stickyBuy?.confidence === 'direct' ? `Buy on ${stickyBuy.vendor}` : 'Check price',
                }}
             />

             <main id="console-panels" className="max-w-[1600px] mx-auto px-4 md:px-8 mt-10 scroll-mt-32">

                {/* CONFIGURATIONS — the question only this site can answer, so it leads
                    on any device that ships in more than one. */}
                {variants.length > 1 && (
                    <Section
                        id="configurations"
                        first
                        hidden={activeTab !== 'configurations'}
                        eyebrow={`${variants.length} configurations of this device`}
                        title="Which one to buy"
                        actions={
                            <button
                                type="button"
                                onClick={() => setIsVariantModalOpen(true)}
                                className="px-3 py-2 border border-line-strong text-fg-secondary hover:border-fg hover:text-fg
                                           font-mono text-ds-caption transition-colors"
                            >
                                Full spec table
                            </button>
                        }
                    >
                        <VariantGuide
                            variants={variants}
                            selectedId={selectedVariantId}
                            onSelect={handleVariantChange}
                            consoleSlug={consoleData.slug}
                        />
                    </Section>
                )}

                {/* PLAYABILITY — the site's one unique asset. */}
                <Section
                    id="playability"
                        first
                        hidden={activeTab !== 'playability'}
                    eyebrow="Measured per system, not estimated"
                    title="Playability"
                >
                    <PlayabilityTiers profile={emulationProfile} />
                </Section>

                {/* SPECIFICATION */}
                <Section
                    id="tech"
                        first
                        hidden={activeTab !== 'tech'}
                    eyebrow="Every recorded field for this configuration"
                    title="Full specifications"
                >
                     <TechnicalReference mergedSpecs={mergedSpecs}  />
                </Section>

             </main>
             </div>

             {/* Below the tabs: always shown. The tab bar's sticky area ends above this. */}
             <div className="max-w-[1600px] mx-auto px-4 md:px-8">
                {/* ABOUT — the description, below the specs so it does not split the fold. */}
                {consoleData.description && (
                    <Section id="about" eyebrow="What it is and who it suits" title="About">
                        <div className="max-w-[72ch]">
                            <SystemAnalysis description={consoleData.description} />
                        </div>
                    </Section>
                )}

                {/* ROW 5: SIMILAR CONSOLES */}
                {/* Where it stands and what else to look at are the same question, so
                    they are one section rather than two the reader has to join up. */}
                <Section
                    id="similar"
                    eyebrow={heroScore ? `Ranked against tier ${heroScore.reach}` : 'Comparable devices'}
                    title="How it stands"
                >
                     {heroScore && (
                         <div className="mb-10">
                             <TierComparison
                             reach={heroScore.reach}
                             stats={heroTierStats}
                             price={heroPrice ? Number(heroPrice) : null}
                             pricePercentile={heroPrice && heroTierStats?.prices.length
                                 ? percentileOf(Number(heroPrice), heroTierStats.prices) : null}
                             score={heroScore.score}
                             scorePercentile={heroTierStats?.scores.length
                                 ? percentileOf(heroScore.score, heroTierStats.scores) : null}
                             batteryMah={mergedSpecs.battery_capacity_mah}
                             batteryWh={mergedSpecs.battery_capacity_wh}
                             batteryPercentile={
                                 // Rank against the population that shares this device's unit.
                                 mergedSpecs.battery_capacity_wh && heroTierStats?.batteriesWh.length
                                     ? percentileOf(Number(mergedSpecs.battery_capacity_wh), heroTierStats.batteriesWh)
                                     : mergedSpecs.battery_capacity_mah && heroTierStats?.batteriesMah.length
                                         ? percentileOf(Number(mergedSpecs.battery_capacity_mah), heroTierStats.batteriesMah)
                                         : null
                             }
                        />
                         </div>
                     )}
                     <SimilarConsoles currentConsole={consoleData} />
                </Section>

                {/* ROW 4: LINKS — reviews and retail */}
                {/* Guard on approval, not on the raw rows. Nothing from the import is
                    approved, so this section is absent until someone greenlights a link
                    in /admin/revenue, and appears by itself once they do. */}
                {(consoleData.links ?? []).some(l => l.approved) && (
                    <Section id="links" eyebrow="Reviews and retail" title="Elsewhere">
                        <ConsoleLinks
                            links={consoleData.links}
                            productName={consoleData.name}
                            manufacturerName={consoleData.manufacturer?.name}
                        />
                    </Section>
                )}

             </div>

            {/* VARIANT COMPARISON MODAL */}
            <SwissModal
                isOpen={isVariantModalOpen}
                onClose={() => setIsVariantModalOpen(false)}
                title={`Compare configurations: ${consoleData.name}`}
            >
                <VariantComparisonTable variants={variants} baseSpecs={consoleData.specs || {}} />
            </SwissModal>

            {/* EMULATION MATRIX MODAL */}
            <SwissModal
                isOpen={isEmulationModalOpen}
                onClose={() => setIsEmulationModalOpen(false)}
                title={`EMULATION MATRIX // ${consoleData.name}`}
            >
                <div className="p-4 md:p-8">
                     <PlayabilityMatrix profile={emulationProfile} />
                </div>
            </SwissModal>
        </div>
    );
};

export default ConsoleDetailView;
