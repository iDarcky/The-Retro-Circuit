import Link from '../ui/HoverPrefetchLink';
import Image from 'next/image';
import type { ConsoleDetails } from '../../lib/types';
import type { ConsoleBlock } from '../../lib/articles';
import { pickBuyTarget } from '../../lib/affiliate';
import AffiliateLink from '../console/AffiliateLink';
import { buttonClass } from '../ds';

/**
 * A console box inside an article, the "shelf card" (picked 2026-12-01): picture with
 * the pick number on the left, label, brand and name, then short + and − lines. The four
 * key numbers sit in one row along the bottom, then the buttons. Everything except the
 * label, price and good/bad lines comes from the database, so specs and the buy link
 * stay current after the article is written.
 */
export default function ConsolePick({ block, console: c, rival, n }: { block: ConsoleBlock; console: ConsoleDetails; rival?: ConsoleDetails; n?: number }) {
    const spec: any = c.specs || {};
    const brand = c.manufacturer?.name;
    const discontinued = (c as any).release_status === 'discontinued';
    const buy = discontinued
        ? null
        : pickBuyTarget({ asin: spec.amazon_asin, name: c.name, manufacturer: brand, links: (c as any).links });
    const launch = Number(spec.price_launch_usd) > 0 ? `$${Math.round(Number(spec.price_launch_usd))}` : null;
    const price = block.price || launch;

    const facts: [string, string | null][] = [
        ['Screen', spec.screen_size_inch ? `${Number(spec.screen_size_inch)}"${spec.display_type ? ` ${spec.display_type}` : ''}` : null],
        ['Chip', spec.soc_name || spec.soc || spec.cpu_model || null],
        ['Battery', spec.battery_capacity_mah ? `${spec.battery_capacity_mah} mAh` : null],
        ['Price', price],
    ];
    const shown = facts.filter(([, v]) => v);
    const btn = 'h-11 min-h-[44px] flex-1 sm:flex-none basis-full sm:basis-auto justify-center';

    return (
        <div className="my-8 border border-line bg-surface-card not-prose">
            <div className="grid grid-cols-1 sm:grid-cols-[220px_minmax(0,1fr)]">
                <Link
                    href={`/consoles/${c.slug}`}
                    className="relative block h-48 sm:h-auto sm:min-h-[220px] bg-surface-raised border-b sm:border-b-0 sm:border-r border-line"
                    aria-label={`${brand ?? ''} ${c.name} specs`.trim()}
                >
                    {c.image_url ? (
                        <Image src={c.image_url} alt={`${brand ?? ''} ${c.name}`.trim()} fill sizes="220px" className="object-contain p-6" />
                    ) : (
                        <span className="absolute inset-0 flex items-center justify-center font-pixel text-fg-muted">?</span>
                    )}
                    {n !== undefined && (
                        <span className="absolute left-0 top-0 bg-page text-black font-pixel text-ds-caption leading-none px-2 py-2">{n}</span>
                    )}
                </Link>

                <div className="p-5 flex flex-col gap-2.5">
                    {block.label && <span className="font-mono text-ds-label text-page">{block.label}</span>}
                    <div>
                        {brand && <div className="font-mono text-ds-caption text-fg-muted">{brand}</div>}
                        <h3 className="m-0 font-sans font-bold text-[26px] leading-tight text-fg">
                            <Link href={`/consoles/${c.slug}`} className="hover:underline underline-offset-4">
                                {c.name}
                            </Link>
                        </h3>
                    </div>
                    {(block.good.length > 0 || block.bad.length > 0) && (
                        <ul className="m-0 mt-1 p-0 list-none grid gap-1 text-[15px] text-fg-secondary">
                            {block.good.map((g) => (
                                <li key={`g-${g}`} className="grid grid-cols-[18px_minmax(0,1fr)]">
                                    <span aria-hidden="true" className="font-mono text-status-success">+</span>
                                    <span><span className="sr-only">Good: </span>{g}</span>
                                </li>
                            ))}
                            {block.bad.map((g) => (
                                <li key={`b-${g}`} className="grid grid-cols-[18px_minmax(0,1fr)]">
                                    <span aria-hidden="true" className="font-mono text-status-error">−</span>
                                    <span><span className="sr-only">Not so good: </span>{g}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            {shown.length > 0 && (
                <dl className="m-0 grid grid-cols-2 md:grid-cols-4 gap-px bg-line border-t border-line">
                    {shown.map(([k, v]) => (
                        <div key={k} className="bg-surface-card px-4 py-3">
                            <dt className="font-mono text-ds-caption text-fg-muted">{k}</dt>
                            <dd className="m-0 font-mono text-[15px] font-semibold text-fg">{v}</dd>
                        </div>
                    ))}
                </dl>
            )}

            <div className="flex flex-wrap gap-2.5 p-4 border-t border-line">
                {buy && (
                    <AffiliateLink
                        href={buy.url}
                        productName={c.name}
                        linkType={buy.confidence === 'direct' ? 'product' : 'search'}
                        placement="article"
                        className={`inline-flex items-center px-4 font-mono text-ds-label text-white bg-violet-600 hover:bg-violet-500 transition-colors ${btn}`}
                    >
                        <span>
                            {buy.confidence === 'direct' ? `Buy on ${buy.vendor}` : `Search ${buy.vendor}`}
                            {price ? ` · ${price}` : ''}
                        </span>
                    </AffiliateLink>
                )}
                {discontinued && (
                    <span className={`inline-flex items-center px-4 border border-line font-mono text-sm text-fg-muted ${btn}`}>No longer sold new</span>
                )}
                <Link href={`/consoles/${c.slug}`} className={`${buttonClass('outline')} ${btn}`}>
                    Full specs
                </Link>
                {rival && (
                    <Link href={`/arena/${c.slug}-vs-${rival.slug}`} className={`${buttonClass('outline')} ${btn}`}>
                        Compare with {rival.name}
                    </Link>
                )}
            </div>
        </div>
    );
}
