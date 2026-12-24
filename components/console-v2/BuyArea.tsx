'use client';

import type { ReactNode } from 'react';
import PlainLink from 'next/link';
import Link from '../ui/HoverPrefetchLink';
import ShopButtons from '../shop/ShopButtons';
import AffiliateDisclosure from '../console/swiss/AffiliateDisclosure';
import type { BuyTarget } from '../../lib/affiliate';
import type { VersionCard } from '../../lib/consoles/versions';
import { money } from '../../lib/utils/money';
import { COLUMN, inlineLink } from './Section';

function Versions({ cards, note, chosen, onChoose }: { cards: VersionCard[]; note: string | null; chosen: string; onChoose: (id: string) => void }) {
    return (
        <div>
            <h2 className="text-[24px] leading-[1.3] font-bold">Pick a version</h2>
            {note && <p className="mt-1 text-fg-secondary">{note}</p>}
            <div className={`mt-[18px] lg:mt-5 grid gap-2.5 lg:gap-3 ${cards.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {cards.map((v) => {
                    const on = v.id === chosen;
                    return (
                        <button
                            key={v.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => onChoose(v.id)}
                            className={`relative flex flex-col lg:grid lg:grid-cols-[18px_minmax(0,1fr)_auto] lg:items-center lg:gap-x-3.5 min-w-0 px-3.5 lg:px-4 py-3 lg:py-3.5 text-left leading-[1.35] border-2 transition-colors ${on ? 'border-link bg-surface-card' : 'border-line hover:border-fg-secondary'}`}
                        >
                            <span aria-hidden="true" className="absolute right-3.5 top-4 lg:static shrink-0 flex w-[18px] h-[18px] p-[3px] border-2 border-fg-secondary"><span className={`flex-1 ${on ? 'bg-link' : ''}`} /></span>
                            <span className="lg:order-1 text-[22px] lg:text-[20px] font-bold tabular-nums pr-6 lg:pr-0">{v.price ? money(v.price) : <span className="text-[17px] font-normal text-fg-secondary">No price yet</span>}</span>
                            <span className="mt-0.5 lg:mt-0 min-w-0 font-bold break-words">{v.title}</span>
                            {v.detail.length > 0 && (
                                <span className="lg:order-2 lg:col-start-2 lg:col-span-2 min-w-0 text-[17px] text-fg-secondary">
                                    {v.detail.map((d, i) => <span key={d}>{i > 0 && ' '}<span className="inline-block">{d}{i < v.detail.length - 1 && ','}</span></span>)}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export interface ExtraShop { url: string; label: string }

/** Versions, price and shops, right under the coloured top. */
export default function BuyArea({ cards, note, chosen, onChoose, price, shops, extraShops, product, priceUsd, compareUrl, beatUrl, gone, instead, checked }: {
    cards: VersionCard[];
    note: string | null;
    chosen: string;
    onChoose: (id: string) => void;
    price: string | null;
    shops: BuyTarget[];
    extraShops: ExtraShop[];
    product: string;
    priceUsd: number | null;
    compareUrl: string;
    /** Where a player logs a game they finished on this handheld. */
    beatUrl: string;
    gone: boolean;
    /** Discontinued consoles: what to get in its place. */
    instead: ReactNode;
    checked: ReactNode;
}) {
    const many = cards.length > 1;
    const heading = gone ? (
        <div>
            <h2 className="text-[28px] lg:text-[34px] leading-[1.2] font-extrabold tracking-[-0.01em]">No longer made</h2>
            {price && <p className="hidden lg:block mt-2 text-[20px] text-fg-secondary">It cost {price} at launch.</p>}
        </div>
    ) : price ? (
        // Phones have the price at the very top, so it is not said again here (owner, Dec 2026).
        <div className="hidden lg:flex items-center gap-6">
            <span aria-live="polite" className={`${many ? 'text-[60px]' : 'text-[92px]'} leading-none font-extrabold tracking-[-0.03em] tabular-nums`}>{price}</span>
            <span className="text-[18px] leading-[1.35] text-fg-secondary">Launch price</span>
        </div>
    ) : (
        <p className="text-[19px] lg:text-[20px] text-fg-secondary">We don’t know the price yet.</p>
    );
    const hasShops = shops.length > 0 || extraShops.length > 0;
    const actions = (
        <div className="flex flex-col gap-2.5 lg:gap-3">
            <ShopButtons
                shops={shops}
                placement="console_buy"
                product={product}
                price={priceUsd}
                tone="buy"
                size="lg"
                label={shops.length > 1 && shops.some((s) => s.condition) ? 'short' : 'responsive'}
                className="!gap-2.5 lg:!gap-3"
            />
            <Link href={compareUrl} className="flex items-center justify-center h-[54px] lg:h-[52px] px-3 border-2 border-line hover:border-fg-secondary font-semibold text-fg transition-colors">Compare with another handheld</Link>
            {/* Never prefetched: the page is drawn per visit and runs the proxy. */}
            <PlainLink href={beatUrl} prefetch={false} className="flex items-center justify-center h-[54px] lg:h-[52px] px-3 border-2 border-line hover:border-fg-secondary font-semibold text-fg transition-colors">I beat a game on this</PlainLink>
            {extraShops.length > 0 && (
                <p className="text-[17px] text-fg-secondary">
                    Also sold at{' '}
                    {extraShops.map((s, i) => (
                        <span key={s.url}>
                            {i > 0 && ', '}
                            <a href={s.url} target="_blank" rel="noopener noreferrer sponsored" data-placement="console_links" data-product={product} data-price={priceUsd ?? undefined} className={inlineLink}>{s.label}</a>
                        </span>
                    ))}
                </p>
            )}
            {hasShops && <AffiliateDisclosure compact className="!font-read !text-[16px]" />}
            {checked}
        </div>
    );

    return (
        <section id="buy" aria-label="Price and shops" className={`${COLUMN} pt-[30px] pb-[34px] lg:pt-11 lg:pb-[50px] scroll-mt-0`}>
            <div className={`grid gap-6 lg:gap-16 lg:grid-cols-[minmax(0,1fr)_420px] ${many && !gone ? 'lg:items-start' : 'lg:items-center'}`}>
                {many && !gone ? (
                    <>
                        <Versions cards={cards} note={note} chosen={chosen} onChoose={onChoose} />
                        <div>{price ? <div className="hidden lg:block mb-[22px]">{heading}</div> : null}{actions}</div>
                    </>
                ) : gone ? (
                    <>
                        <div className="flex flex-col gap-6">
                            {heading}
                            {many && <Versions cards={cards} note={note} chosen={chosen} onChoose={onChoose} />}
                            {instead && <div className="lg:max-w-[420px]">{actions}</div>}
                        </div>
                        {instead ? <div className="max-lg:order-first max-lg:hidden">{instead}</div> : actions}
                        {instead && <div className="lg:hidden">{instead}</div>}
                    </>
                ) : (
                    <>{heading}{actions}</>
                )}
            </div>
        </section>
    );
}
