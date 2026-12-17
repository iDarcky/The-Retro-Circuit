import Link from '../ui/HoverPrefetchLink';
import { ArrowRight } from 'lucide-react';
import Bit from '../brand/Bit';
import type { HomeData } from './home-types';

/* The bento under "Just added" (picked 2026-11-30): one grid in place of the four plain
 * section tiles and the Finder box. Consoles is the big tile with three handhelds; VS,
 * News, Fabricators and the Finder share the rest. Each tile keeps its page colour as a
 * top line. Phones: Consoles full width, the other four two by two. */

const tile = 'group -ml-px -mt-px border border-line border-t-2 bg-surface-card hover:bg-surface-raised transition-colors min-w-0 flex flex-col p-4 md:p-5';

function Head({ title, sub }: { title: string; sub: string }) {
    return (
        <>
            <span className="flex items-center justify-between gap-2">
                <span className="text-ds-body md:text-ds-heading font-semibold text-fg">{title}</span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-fg-muted group-hover:text-fg group-hover:translate-x-0.5 transition" />
            </span>
            <span className="mt-1 block font-mono text-ds-caption text-fg-muted">{sub}</span>
        </>
    );
}

export default function HomeBento({ data }: { data: HomeData }) {
    const shelf = data.newest.filter((d) => d.image).slice(0, 3);
    const pair = data.pairs[0];
    const guide = data.guides[0];
    return (
        <nav aria-label="Sections" className="px-5 md:px-12 pt-14 md:pt-20">
            <div className="max-w-[1200px] mx-auto grid grid-cols-2 md:grid-cols-4 pl-px pt-px">
                <Link href="/consoles" className={`${tile} col-span-2 md:row-span-2 border-t-cyan-400`}>
                    <Head title="Consoles" sub={`${data.count} handhelds, every spec`} />
                    {shelf.length > 0 && (
                        <span className="mt-4 md:mt-auto md:pt-6 grid grid-cols-3 gap-2 md:gap-3">
                            {shelf.map((d) => (
                                <span key={d.slug} className="min-w-0 flex flex-col items-center gap-2 px-2 py-3 md:py-5 bg-surface-raised border border-line">
                                    <span className="h-14 md:h-24 w-full flex items-center justify-center">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={d.image!} alt="" loading="lazy" className="max-h-full max-w-[85%] object-contain" />
                                    </span>
                                    <span className="w-full text-center text-ds-caption md:text-ds-label text-fg-secondary truncate">{d.label}</span>
                                </span>
                            ))}
                        </span>
                    )}
                </Link>

                <Link href="/arena" className={`${tile} border-t-blue-500`}>
                    <Head title="VS Mode" sub="Any two, side by side" />
                    {pair && (
                        <span className="mt-auto pt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-ds-caption md:text-ds-label">
                            <span className="text-blue-400 truncate">{pair.a.label}</span>
                            <span className="bg-white text-black font-pixel text-ds-caption leading-none px-1 py-1">VS</span>
                            <span className="text-red-400 truncate">{pair.b.label}</span>
                        </span>
                    )}
                </Link>

                <Link href="/news" className={`${tile} border-t-orange-400`}>
                    <Head title="News & Guides" sub="Buying guides and rankings" />
                    {guide && <span className="mt-auto pt-4 text-ds-caption md:text-ds-label text-fg-secondary line-clamp-2">{guide.title}</span>}
                </Link>

                <Link href="/fabricators" className={`${tile} border-t-emerald-400`}>
                    <Head title="Fabricators" sub="The brands behind them" />
                    <span className="mt-auto pt-4 text-ds-number leading-none text-emerald-400 tabular-nums">{data.brands}</span>
                    <span className="font-mono text-ds-caption text-fg-muted">brands</span>
                </Link>

                <Link href="/finder" className={`${tile} border-t-violet-500`}>
                    <Head title="Not sure?" sub="Bit picks three for you" />
                    <span className="mt-auto pt-3 flex items-end justify-between gap-2">
                        <span className="font-mono text-ds-label text-violet-400">Find my handheld: 1-minute quiz</span>
                        <span aria-hidden="true" className="shrink-0"><Bit size={56} /></span>
                    </span>
                </Link>
            </div>
        </nav>
    );
}
