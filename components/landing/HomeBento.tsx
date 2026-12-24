import Link from '../ui/HoverPrefetchLink';
import { ArrowRight } from 'lucide-react';
import Bit from '../brand/Bit';
import '../arena-v2/vs.css';
import { COLUMN, whole } from '../look/styles';
import type { HomeData } from './home-types';

/* The bento under "Just added" (picked 2026-11-30): one grid with a tile per section. Every tile
 * wears the colour of the page it leads to. Consoles is the big one with three handhelds; VS,
 * News, Fabricators and the Finder share the rest. Phones: Consoles full width, then VS, then the
 * others. */

const tile = 'cp-band group relative min-w-0 flex flex-col bg-band text-band-ink px-4 lg:px-6 pt-4 lg:pt-5';

function Head({ title, sub }: { title: string; sub: string }) {
    return (
        <>
            <span className="flex items-start justify-between gap-2">
                <span className="text-[22px] lg:text-[27px] leading-[1.15] font-extrabold tracking-[-0.01em] group-hover:underline underline-offset-4 decoration-2">{title}</span>
                <ArrowRight size={24} strokeWidth={2.5} aria-hidden="true" className="shrink-0 mt-0.5 lg:mt-1 hidden sm:block motion-safe:group-hover:translate-x-1 motion-safe:transition-transform" />
            </span>
            <span className="mt-1 block text-[17px] lg:text-[18px] leading-[1.35]">{sub}</span>
        </>
    );
}

export default function HomeBento({ data }: { data: HomeData }) {
    const shelf = data.newest.filter((d) => d.image).slice(0, 3);
    const pair = data.pairs[0];
    const guide = data.guides[0];
    return (
        <nav aria-label="Sections" className={`${COLUMN} pt-10 lg:pt-16`}>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
                <Link href="/consoles" data-tone="cyan" className={`${tile} col-span-2 lg:row-span-2 min-h-[230px] lg:min-h-[440px]`}>
                    <Head title="Consoles" sub={`${data.count} handhelds, every spec`} />
                    {shelf.length > 0 && (
                        <span className="grow grid grid-cols-3 lg:grid-cols-2 gap-x-4 lg:gap-x-8 gap-y-4 items-center py-4 lg:py-7">
                            {shelf.map((d, i) => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img key={d.slug} src={d.image!} alt="" loading="lazy" decoding="async" className={`w-full object-contain h-[96px] ${i === 0 ? 'lg:col-span-2 lg:h-[190px]' : 'lg:h-[116px]'}`} />
                            ))}
                        </span>
                    )}
                </Link>

                <Link href="/arena" className={`${tile} vs-wide col-span-2 !bg-transparent min-h-[210px]`}>
                    <span data-side="a" className="absolute inset-y-0 left-0 w-1/2"><span className="vs-half vs-half-a" /></span>
                    <span data-side="b" className="absolute inset-y-0 right-0 w-1/2"><span className="vs-half vs-half-b" /></span>
                    <span className="relative flex flex-col grow">
                        <Head title="VS Mode" sub="Any two, side by side" />
                        {pair && (
                            <span className="grow grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-3">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {pair.a.image ? <img src={pair.a.image} alt={pair.a.label} loading="lazy" decoding="async" className="mx-auto h-[92px] lg:h-[112px] w-full object-contain" /> : <span />}
                                <span className="bg-[#17131f] text-white font-pixel text-[16px] leading-none px-2.5 py-2.5">VS</span>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {pair.b.image ? <img src={pair.b.image} alt={pair.b.label} loading="lazy" decoding="async" className="mx-auto h-[92px] lg:h-[112px] w-full object-contain" /> : <span />}
                            </span>
                        )}
                    </span>
                </Link>

                <Link href="/news" data-tone="peach" className={`${tile} pb-4 lg:pb-5`}>
                    <Head title="News & Guides" sub="Buying guides and rankings" />
                    {guide && <span className="mt-auto pt-4 text-[17px] lg:text-[19px] leading-[1.3] font-bold">{whole(guide.title)}</span>}
                </Link>

                <Link href="/fabricators" data-tone="mint" className={`${tile} pb-4 lg:pb-5`}>
                    <Head title="Fabricators" sub="The brands behind them" />
                    <span className="mt-auto pt-4 flex items-baseline gap-2.5">
                        <span className="text-[44px] lg:text-[56px] leading-none font-extrabold tracking-[-0.03em]">{data.brands}</span>
                        <span className="text-[17px] lg:text-[18px]">brands</span>
                    </span>
                </Link>

                <Link href="/finder" className={`${tile} col-span-2 lg:col-span-4 !flex-row items-end justify-between gap-5`}>
                    <span className="pb-5 lg:pb-7 lg:pt-3">
                        <span className="block text-[22px] lg:text-[27px] leading-[1.15] font-extrabold tracking-[-0.01em]">Not sure?</span>
                        <span className="mt-1 block text-[17px] lg:text-[18px] leading-[1.35]">Bit picks three for you</span>
                        <span className="mt-3 inline-block font-bold text-[18px] lg:text-[19px] underline underline-offset-4 decoration-1 group-hover:decoration-2">Find my handheld: 1-minute quiz</span>
                    </span>
                    <span aria-hidden="true" className="shrink-0 -mb-1 lg:mr-10"><Bit size={132} /></span>
                </Link>
            </div>
        </nav>
    );
}
