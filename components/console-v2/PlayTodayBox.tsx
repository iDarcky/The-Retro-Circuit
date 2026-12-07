import Image from 'next/image';
import Link from '../ui/HoverPrefetchLink';
import AffiliateDisclosure from '../console/swiss/AffiliateDisclosure';
import ShopButtons from '../shop/ShopButtons';
import type { PlayToday } from '../../lib/consoles/play-today';

/**
 * Classic (discontinued) console pages: one modern handheld that plays the same games,
 * picked by hand in lib/consoles/play-today.ts. Sits beside the photo, where the Buy
 * box would be on a current console.
 */
export default function PlayTodayBox({ pick, className = "" }: { pick: PlayToday; className?: string }) {
    const label = [pick.brand, pick.name].filter(Boolean).join(' ');
    return (
        <section aria-labelledby="play-today" className={`border border-line bg-surface-card text-left ${className}`}>
            <h2 id="play-today" className="px-4 pt-3 font-mono text-ds-caption text-fg-muted">
                Play these games today
            </h2>
            <Link href={`/consoles/${pick.slug}`} className="flex items-center gap-4 px-4 py-3 hover:bg-surface-raised transition-colors">
                <span className="relative w-20 h-16 shrink-0 bg-surface-raised border border-line">
                    {pick.image ? (
                        <Image src={pick.image} alt={label} fill sizes="80px" className="object-contain p-1.5" />
                    ) : null}
                </span>
                <span className="min-w-0">
                    <span className="block font-sans font-semibold text-ds-body text-fg truncate">{label}</span>
                    <span className="block text-ds-caption text-fg-secondary">{pick.why}</span>
                </span>
            </Link>
            <div className="px-4 pb-4 flex flex-wrap items-center gap-2">
                {pick.price && <span className="font-sans font-semibold text-ds-body text-fg mr-auto">from ${pick.price}</span>}
                <Link
                    href={pick.compareUrl}
                    className="flex items-center justify-center px-3 h-10 border border-fg-muted text-fg font-mono text-ds-caption hover:bg-fg hover:text-surface-page transition-colors"
                >
                    Compare
                </Link>
            </div>
            <ShopButtons shops={pick.shops} placement="console_play_today" product={pick.name} price={pick.price} tone="violet" label="long" size="sm" className="px-4 pb-4 [&>a]:h-10" />
            {pick.shops.length > 0 && <AffiliateDisclosure compact className="px-4 pb-3" />}
        </section>
    );
}
