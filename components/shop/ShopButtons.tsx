import type { FC } from 'react';
import { shopName, type BuyTarget } from '../../lib/affiliate';

/* Equal shop buttons (owner, 2026-12-07): Amazon and AliExpress side by side, same size,
 * same style, shop name only. One shop = one full-width button. A search link (no known
 * listing) keeps the dashed look so it reads as less certain.
 *
 * `tone` picks the surface the buttons sit on: `outline` (the usual secondary button),
 * `violet` (guide pick boxes), `white` (the Finder's violet winner card), `buy` (the console
 * page, with sizes `lg` and `bar`, which use that page's reading font).
 * `label`: `long` = "Buy on Amazon", `short` = "Amazon", `responsive` = short below md.
 * Clicks are counted by OutboundClickTracker through the data-* attributes. */

type Tone = 'outline' | 'violet' | 'white' | 'buy';

const TONES: Record<Tone, string> = {
    outline: 'border border-fg-muted text-fg hover:bg-fg hover:text-surface-page',
    violet: 'bg-violet-600 hover:bg-violet-500 text-white',
    white: 'bg-white text-black hover:bg-black hover:text-white',
    buy: 'bg-buy hover:bg-buy-hover text-white',
};
const SEARCH: Record<Tone, string> = {
    outline: 'border border-dashed border-line-strong text-fg-secondary hover:border-fg hover:text-fg',
    violet: 'border border-dashed border-line-strong text-fg-secondary hover:border-fg hover:text-fg',
    // On the Finder's violet card the grey version was nearly unreadable.
    white: 'border border-dashed border-white/70 text-white hover:bg-white hover:text-black',
    buy: 'border-2 border-fg-secondary text-fg hover:bg-fg hover:border-fg hover:text-surface-page',
};
const SIZES = {
    md: 'font-mono px-3 py-3 text-ds-label',
    sm: 'font-mono px-3 h-9 text-ds-caption',
    lg: 'font-read font-bold px-2 h-14 text-[18px]',
    bar: 'font-read font-bold px-[11px] lg:px-[18px] h-11 text-[16px] lg:text-[17px]',
} as const;

export function shopLabel(s: BuyTarget, mode: 'long' | 'short' | 'responsive') {
    // "Amazon (renewed)" when the listing is refurbished or used, so nobody expects new.
    const short = shopName(s);
    const long = s.confidence === 'direct' ? `Buy on ${short}` : `Search ${s.vendor}`;
    if (s.confidence === 'search') return mode === 'short' ? `Search ${s.vendor}` : long;
    if (mode === 'short') return short;
    if (mode === 'long') return long;
    return (
        <>
            <span className="md:hidden">{short}</span>
            <span className="hidden md:inline">{long}</span>
        </>
    );
}

const ShopButtons: FC<{
    shops: BuyTarget[];
    placement: string;
    product: string;
    price?: number | null;
    tone?: Tone;
    label?: 'long' | 'short' | 'responsive';
    /** Stack the buttons instead of putting them side by side (narrow VS columns on phones). */
    stack?: 'always' | 'phone' | 'never';
    size?: keyof typeof SIZES;
    className?: string;
}> = ({ shops, placement, product, price, tone = 'outline', label = 'responsive', stack = 'never', size = 'md', className = '' }) => {
    if (shops.length === 0) return null;
    const cols = shops.length > 1
        ? stack === 'always' ? 'grid-cols-1' : stack === 'phone' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-2'
        : 'grid-cols-1';
    return (
        <div className={`grid ${cols} gap-2 ${className}`}>
            {shops.map((s) => (
                <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    data-placement={placement}
                    data-product={product}
                    data-price={price ?? undefined}
                    className={`flex items-center justify-center text-center whitespace-nowrap transition-colors ${SIZES[size]} ${s.confidence === 'direct' ? TONES[tone] : SEARCH[tone]}`}
                >
                    {shopLabel(s, label)}
                </a>
            ))}
        </div>
    );
};

export default ShopButtons;
