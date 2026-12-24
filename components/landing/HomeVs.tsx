import Link from '../ui/HoverPrefetchLink';
import '../arena-v2/vs.css';
import { button, inlineLink, whole, WIDE } from '../look/styles';
import { money } from '../../lib/utils/money';
import type { HomeDevice, HomePair } from './home-types';

function Side({ d, side }: { d: HomeDevice; side: 'a' | 'b' }) {
    return (
        <div data-side={side} className={`relative text-band-ink flex flex-col ${side === 'b' ? 'items-end text-right' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {d.image && <img src={d.image} alt="" loading="lazy" decoding="async" className="mx-auto w-[82%] max-w-[330px] aspect-square object-contain" />}
            <p className="mt-3 lg:mt-5 text-[24px] md:text-[38px] xl:text-[50px] leading-[1.05] font-extrabold tracking-[-0.03em]">{whole(d.label)}</p>
            <p className="mt-1.5 text-[17px] lg:text-[20px]">{[d.screenIn ? `${d.screenIn}" screen` : null, d.price ? money(d.price) : null].filter(Boolean).join(', ')}</p>
        </div>
    );
}

/** VS Mode, full width: one matchup big, the next ones as links. */
export default function HomeVs({ pairs: [first, ...rest] }: { pairs: HomePair[] }) {
    return (
        <section aria-labelledby="home-vs" className="pt-16 lg:pt-28">
            <h2 id="home-vs" className="sr-only">VS Mode</h2>
            <div className="cp-band vs-wide relative overflow-hidden bg-p2">
                <span data-side="a" className="absolute inset-y-0 left-0 w-1/2"><span className="vs-half vs-half-a" /></span>
                <span data-side="b" className="absolute inset-y-0 right-0 w-1/2"><span className="vs-half vs-half-b" /></span>
                <div className={`${WIDE} relative py-8 lg:py-14`}>
                    <div className="grid grid-cols-2 gap-x-10 lg:gap-x-40">
                        <Side d={first.a} side="a" />
                        <Side d={first.b} side="b" />
                    </div>
                    <span aria-hidden="true" className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 bg-[#17131f] text-white font-pixel text-[20px] lg:text-[38px] leading-none px-3 py-3 lg:px-6 lg:py-6">VS</span>
                </div>
            </div>
            <div className={`${WIDE} pt-5 lg:pt-7 flex flex-col lg:flex-row lg:items-center gap-x-10 gap-y-3`}>
                <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                    <Link href={first.href} className={button.main}>Compare these two</Link>
                    <Link href="/arena" className={button.line}>Pick your own</Link>
                </div>
                <p className="leading-[1.5]">
                    Or see{' '}
                    {rest.map((p, i) => (
                        <span key={p.href}>
                            {i > 0 && (i === rest.length - 1 ? ' or ' : ', ')}
                            <Link href={p.href} className={`${inlineLink} inline-block py-2`}>{whole(p.a.label)} vs {whole(p.b.label)}</Link>
                        </span>
                    ))}.
                </p>
            </div>
        </section>
    );
}
