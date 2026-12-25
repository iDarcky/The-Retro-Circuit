import Link from 'next/link';
import '../../arena-v2/vs.css';
import './ideas.css';
import { loadHomeData } from '../home-data';
import FinderStart from '../FinderStart';
import HomeShelf from '../HomeShelf';
import Newsletter from '../Newsletter';
import Bit from '../../brand/Bit';
import { Look } from '../../look/Look';
import { button, h2, inlineLink, whole, WIDE } from '../../look/styles';
import { money } from '../../../lib/utils/money';
import { loadIdeas, type Item } from './data';
import KindsHero from './KindsHero';
import Pic from './Pic';
import ShelfHero from './ShelfHero';
import StarHero from './StarHero';
import Switch from './Switch';

const big = `${h2} !text-[38px] lg:!text-[56px] !leading-[1.02] !tracking-[-0.035em]`;
const gap = 'pt-16 lg:pt-28';

export default async function IdeasPage() {
    const [home, d] = await Promise.all([loadHomeData(), loadIdeas()]);
    const finder = (
        <section aria-labelledby="home-finder" className={`${WIDE} ${gap} grid lg:grid-cols-2 gap-x-16 gap-y-7 lg:items-center`}>
            <div className="flex lg:block items-end gap-4">
                <span className="order-2 lg:order-none shrink-0 lg:hidden"><Bit size={104} /></span>
                <span className="hidden lg:block mb-8"><Bit size={230} /></span>
                <div className="grow">
                    <h2 id="home-finder" className={big}>What best describes you?</h2>
                    <p className="mt-3 max-w-[40ch] lg:text-[20px] text-fg-secondary">Pick one, answer seven more, and Bit finds three handhelds that fit. It takes about a minute.</p>
                </div>
            </div>
            <FinderStart />
        </section>
    );
    const Side = ({ i, side }: { i: Item; side: 'a' | 'b' }) => (
        <div data-side={side} className={`text-band-ink flex flex-col ${side === 'b' ? 'items-end text-right' : ''}`}>
            <span className="self-center" style={{ ['--size' as string]: 'clamp(150px, 24vw, 350px)' }}><Pic item={i} /></span>
            <p className="mt-4 lg:mt-7 text-[24px] md:text-[38px] xl:text-[50px] leading-[1.05] font-extrabold tracking-[-0.03em]">{i.name}</p>
            <p className="mt-1.5 text-[17px] lg:text-[20px]">{[i.screen && `${i.screen}" screen`, i.price && money(i.price)].filter(Boolean).join(', ')}</p>
        </div>
    );
    const vs = (
        <section aria-label="VS Mode" className={gap}>
            <div className="cp-band vs-wide relative overflow-hidden bg-p2">
                <span data-side="a" className="absolute inset-y-0 left-0 w-1/2"><span className="vs-half vs-half-a" /></span>
                <span data-side="b" className="absolute inset-y-0 right-0 w-1/2"><span className="vs-half vs-half-b" /></span>
                <div className={`${WIDE} relative py-9 lg:py-14`}>
                    <div className="grid grid-cols-2 gap-x-10 lg:gap-x-40"><Side i={d.vs[0]} side="a" /><Side i={d.vs[1]} side="b" /></div>
                    <span aria-hidden="true" className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 bg-[#17131f] text-white font-pixel text-[20px] lg:text-[38px] leading-none px-3 py-3 lg:px-6 lg:py-6">VS</span>
                </div>
            </div>
            <div className={`${WIDE} pt-5 lg:pt-7 flex flex-col sm:flex-row gap-3`}>
                <Link href="/arena/analogue-pocket-vs-ayaneo-pocket-dmg" prefetch={false} className={button.main}>Compare these two</Link>
                <Link href="/arena" className={button.line}>Pick your own</Link>
            </div>
        </section>
    );
    const newest = (
        <section aria-labelledby="just-added" className={gap}>
            <div className={WIDE}><h2 id="just-added" className={big}>New this year</h2></div>
            <ul className="home-rail mt-6 lg:mt-9 flex gap-3 lg:gap-4 overflow-x-auto no-scrollbar snap-x snap-proximity">
                {d.newest.map((i) => (
                    <li key={i.slug} data-kind={i.kind} className="snap-start shrink-0 w-[262px] lg:w-[340px]">
                        <Link href={`/consoles/${i.slug}`} prefetch={false} className="cp-band group flex flex-col h-full bg-band text-band-ink">
                            <span className="flex items-center justify-center h-[250px] lg:h-[320px] [--size:158px] lg:[--size:205px]"><Pic item={i} className="motion-safe:transition-transform motion-safe:duration-300 group-hover:-translate-y-2" /></span>
                            <span className="px-5 pb-5 leading-[1.25]"><span className="block text-[22px] lg:text-[25px] font-extrabold tracking-[-0.02em]">{i.name}</span>{i.price && <span className="block mt-1">{money(i.price)}</span>}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
    const end = (
        <>
            <div className={`${WIDE} ${gap} grid lg:grid-cols-2 gap-x-16 gap-y-14`}>
                <section data-tone="yellow">
                    <h2 className={h2}>Buying guides</h2>
                    <ul className="mt-5 border-t border-line">{home.guides.map((g) => <li key={g.href} className="border-b border-line"><Link href={g.href} prefetch={false} className="block py-3 lg:py-3.5 text-[20px] lg:text-[23px] leading-[1.3] font-bold hover:text-link">{whole(g.title)}</Link></li>)}</ul>
                </section>
                <section data-tone="mint">
                    <h2 className={h2}>{home.brands.length} brands</h2>
                    <p><Link href="/fabricators" className={`${inlineLink} inline-block py-2.5`}>See who makes what</Link></p>
                    <ul className="mt-3 flex flex-wrap gap-2">{home.brands.map((b) => <li key={b.href}><Link href={b.href} prefetch={false} className="flex items-center min-h-[48px] px-4 bg-surface-card hover:bg-band hover:text-band-ink font-semibold transition-colors">{b.name}</Link></li>)}</ul>
                </section>
            </div>
            <Newsletter wide />
        </>
    );
    const shelf = <HomeShelf items={home.shelf} />;
    return (
        <Look page="home" tone="violet" className="pb-6 lg:pb-12 overflow-x-clip">
            <Switch
                a={<><ShelfHero sets={d.sets} total={d.total} />{finder}{vs}{newest}{end}</>}
                b={<><StarHero stars={d.stars} total={d.total} />{shelf}{finder}{vs}{end}</>}
                c={<><KindsHero kinds={d.kinds} count={d.count} total={d.total} />{shelf}{finder}{vs}{newest}{end}</>}
            />
        </Look>
    );
}
