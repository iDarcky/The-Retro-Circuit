import Link from '../ui/HoverPrefetchLink';
import AffiliateDisclosure from '../console/swiss/AffiliateDisclosure';
import ShopButtons from '../shop/ShopButtons';
import type { PlayToday } from '../../lib/consoles/play-today';

/**
 * Discontinued console pages: one modern handheld that plays the same games, picked by hand
 * in lib/consoles/play-today.ts. It takes the place of the shops.
 */
export default function PlayTodayBox({ pick }: { pick: PlayToday }) {
    const label = [pick.brand, pick.name].filter(Boolean).join(' ');
    return (
        <section aria-labelledby="play-today" className="bg-surface-card px-5 pt-[22px] pb-6 lg:px-7 lg:pt-[26px] lg:pb-7">
            <h2 id="play-today" className="text-[24px] leading-[1.3] font-bold">Play these games today</h2>
            <div className="mt-4 flex items-center gap-[18px]">
                {pick.image && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={pick.image} alt="" loading="lazy" className="block w-[104px] h-[84px] lg:w-[132px] lg:h-[100px] object-contain shrink-0" />
                )}
                <div className="min-w-0 leading-[1.35]">
                    <Link href={`/consoles/${pick.slug}`} className="text-[20px] font-bold text-fg underline underline-offset-4 decoration-1 hover:decoration-2">{label}</Link>
                    <div className="mt-1 text-fg-secondary">{pick.why}</div>
                    {pick.price && <div className="mt-1 font-bold">From ${pick.price}</div>}
                </div>
            </div>
            <ShopButtons shops={pick.shops} placement="console_play_today" product={pick.name} price={pick.price} tone="buy" size="lg" className="mt-5 !gap-3" />
            {pick.shops.length > 0 && <AffiliateDisclosure compact className="mt-3 !font-read !text-[16px]" />}
        </section>
    );
}
