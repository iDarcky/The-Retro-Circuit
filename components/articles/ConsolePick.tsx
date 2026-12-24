import Link from '../ui/HoverPrefetchLink';
import type { ConsoleDetails } from '../../lib/types';
import type { ConsoleBlock } from '../../lib/articles';
import { pickShops } from '../../lib/affiliate';
import ShopButtons from '../shop/ShopButtons';
import { PixelMark } from '../console-v2/PixelIcon';
import Tile from '../look/Tile';
import { button, whole } from '../look/styles';
import { money } from '../../lib/utils/money';

/**
 * A console box inside an article, the "shelf card" (picked 2026-12-01): picture with
 * the pick number on the left, label and name, then short plus and minus lines. The four
 * key numbers sit in one row along the bottom, then the buttons. Everything except the
 * label, price and good/bad lines comes from the database, so specs and the buy link
 * stay current after the article is written.
 */
export default function ConsolePick({ block, console: c, rival, n }: { block: ConsoleBlock; console: ConsoleDetails; rival?: ConsoleDetails; n?: number }) {
    const spec: any = c.specs || {};
    const brand = c.manufacturer?.name;
    const discontinued = (c as any).release_status === 'discontinued';
    const shops = pickShops({ asin: spec.amazon_asin, condition: spec.amazon_condition, name: c.name, manufacturer: brand, links: (c as any).links, discontinued });
    const launch = Number(spec.price_launch_usd) > 0 ? money(Math.round(Number(spec.price_launch_usd))) : null;
    const price = block.price || launch;

    const facts: [string, string | null][] = [
        ['Screen', spec.screen_size_inch ? `${Number(spec.screen_size_inch)}"${spec.display_type ? ` ${spec.display_type}` : ''}` : null],
        ['Chip', spec.soc_name || spec.cpu_model || null],
        ['Battery', spec.battery_capacity_mah ? `${spec.battery_capacity_mah} mAh` : null],
        // An article may give today's price; otherwise it is the launch price, and says so.
        [block.price ? 'Price' : 'Launch price', price],
    ];
    const shown = facts.filter(([, v]) => v);
    const full = brand && !c.name.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${c.name}` : c.name;

    return (
        <div className="my-9 lg:my-11 bg-surface-card">
            <div className="grid sm:grid-cols-[230px_minmax(0,1fr)]">
                <Link href={`/consoles/${c.slug}`} className="relative flex" aria-label={`${full} specs`}>
                    <Tile src={c.image_url} alt={full} kind={(c as any).device_category} sizes="(min-width: 640px) 230px, 92vw" pad="p-6" className="w-full h-[200px] sm:h-auto sm:min-h-[230px]" />
                    {n !== undefined && <span className="absolute left-0 top-0 bg-[#17131f] text-white font-pixel text-[18px] leading-none px-3 pt-3 pb-2.5">{n}</span>}
                </Link>
                <div className="px-5 lg:px-7 py-5 lg:py-6">
                    {block.label && <p className="text-[18px] font-bold text-link">{block.label}</p>}
                    <h3 className="text-[26px] lg:text-[30px] leading-[1.15] font-extrabold tracking-[-0.01em]">
                        <Link href={`/consoles/${c.slug}`} className="hover:underline underline-offset-4 decoration-2">{whole(full)}</Link>
                    </h3>
                    {(block.good.length > 0 || block.bad.length > 0) && (
                        <ul className="mt-3.5 flex flex-col gap-2 leading-[1.4]">
                            {block.good.map((g) => (
                                <li key={`g-${g}`} className="flex gap-3"><PixelMark name="plus" label="Good:" className="mt-[3px] w-5 h-5 text-status-success" /><span>{g}</span></li>
                            ))}
                            {block.bad.map((g) => (
                                <li key={`b-${g}`} className="flex gap-3"><PixelMark name="minus" label="Not so good:" className="mt-[3px] w-5 h-5 text-status-warning" /><span>{g}</span></li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            {shown.length > 0 && (
                <dl className="grid grid-cols-2 md:grid-cols-4 border-t border-line">
                    {shown.map(([k, v]) => (
                        <div key={k} className="px-5 md:px-4 lg:px-5 py-3 md:border-l border-line first:border-l-0 even:border-l max-md:[&:nth-child(n+3)]:border-t">
                            <dt className="text-[16px] leading-[1.35] text-fg-secondary">{k}</dt>
                            <dd className="font-bold leading-[1.3] break-words">{v}</dd>
                        </div>
                    ))}
                </dl>
            )}

            <div className="flex flex-col gap-2.5 lg:gap-3 p-5 border-t border-line">
                <ShopButtons
                    shops={shops}
                    placement="article"
                    product={c.name}
                    price={Number(spec.price_launch_usd) > 0 ? Number(spec.price_launch_usd) : null}
                    tone="buy"
                    size="lg"
                    label="responsive"
                    className="!gap-2.5 lg:!gap-3"
                />
                {discontinued && <p className="text-fg-secondary">No longer sold new.</p>}
                <div className="flex flex-wrap gap-2.5 lg:gap-3">
                    <Link href={`/consoles/${c.slug}`} className={`${button.line} grow`}>Full specs</Link>
                    {rival && <Link href={`/arena/${c.slug}-vs-${rival.slug}`} className={`${button.line} grow`}>Compare with {whole(rival.name)}</Link>}
                </div>
            </div>
        </div>
    );
}
