import Link from '../ui/HoverPrefetchLink';
import { loadHomeData } from './home-data';
import AwardsStrip from './AwardsStrip';
import FinderStart from './FinderStart';
import HomeShelf from './HomeShelf';
import HomeVs from './HomeVs';
import JustAdded from './JustAdded';
import Lineup from './Lineup';
import Newsletter from './Newsletter';
import Bit from '../brand/Bit';
import { featuredAwards } from '../../lib/awards/badges';
import { Look } from '../look/Look';
import { button, h2, inlineLink, whole, WIDE } from '../look/styles';

const allLink = `${inlineLink} inline-block py-2.5`;

export default async function LandingPage() {
    const data = await loadHomeData();

    // A gold strip leading to the year's awards: on previews now, on the live site once the
    // edition is live (the countdown first, then the winners; lib/awards/badges.ts).
    const awards = featuredAwards();

    return (
        <Look page="home" tone="violet" className="pb-6 lg:pb-12 overflow-x-clip">
            {awards && <AwardsStrip year={awards.year} href={awards.href} opensAt={awards.opensAt} />}

            <header className={`${WIDE} pt-8 lg:pt-8 lg:pb-10 grid lg:grid-cols-[minmax(0,350px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,430px)_minmax(0,1fr)] gap-x-10 xl:gap-x-14 gap-y-2 md:gap-y-8 lg:items-end`}>
                <div className="lg:self-center">
                    <h1 className="font-extrabold tracking-[-0.04em] leading-[.96] text-[clamp(34px,11.4vw,64px)] md:text-[80px] lg:text-[74px] xl:text-[92px]">
                        Every <br className="hidden lg:block" />handheld. <br />Every <br className="hidden lg:block" />spec.
                    </h1>
                    <p className="mt-4 lg:mt-6 max-w-[34ch] text-balance text-[19px] lg:text-[21px] leading-[1.4] text-fg-secondary">
                        {data.count} retro gaming handhelds, compared side by side.
                    </p>
                    <div className="mt-6 lg:mt-8 grid grid-cols-[3fr_2fr] sm:flex gap-3">
                        <Link href="/finder" className={`${button.main} !px-4 sm:!px-6`}>Find my handheld</Link>
                        <Link href="/consoles" className={`${button.line} !px-4 sm:!px-6`}>Browse all</Link>
                    </div>
                </div>
                {data.lineup.length > 0 && <Lineup devices={data.lineup} />}
            </header>

            {data.newest.length > 0 && <JustAdded devices={data.newest} count={data.count} />}

            <section aria-labelledby="home-finder" className={`${WIDE} pt-16 lg:pt-28 grid lg:grid-cols-2 gap-x-16 gap-y-7 lg:items-center`}>
                <div className="flex lg:block items-end gap-4">
                    <span className="order-2 lg:order-none shrink-0 lg:hidden"><Bit size={104} /></span>
                    <span className="hidden lg:block mb-8"><Bit size={230} /></span>
                    <div className="grow">
                        <h2 id="home-finder" className={`${h2} lg:!text-[52px] lg:!leading-[1.05] lg:!tracking-[-0.03em]`}>What best describes you?</h2>
                        <p className="mt-3 max-w-[40ch] lg:text-[20px] text-fg-secondary">Pick one, answer seven more, and Bit finds three handhelds that fit. It takes about a minute.</p>
                    </div>
                </div>
                <FinderStart />
            </section>

            {data.pairs.length > 0 && <HomeVs pairs={data.pairs} />}

            {data.shelf.length > 0 && <HomeShelf items={data.shelf} />}

            <div className={`${WIDE} pt-16 lg:pt-28 grid lg:grid-cols-2 gap-x-16 gap-y-14`}>
                <section aria-labelledby="home-guides" data-tone="yellow">
                    <h2 id="home-guides" className={h2}>Buying guides</h2>
                    <p><Link href="/news" className={allLink}>All news and guides</Link></p>
                    <ul className="mt-3 lg:mt-4 border-t border-line">
                        {data.guides.map((g) => (
                            <li key={g.href} className="border-b border-line">
                                <Link href={g.href} className={`block py-3 lg:py-3.5 text-[20px] lg:text-[23px] leading-[1.3] font-bold hover:text-link hover:underline underline-offset-[6px] decoration-2`}>{whole(g.title)}</Link>
                            </li>
                        ))}
                    </ul>
                </section>
                <section aria-labelledby="home-brands" data-tone="mint">
                    <h2 id="home-brands" className={h2}>{data.brands.length} brands</h2>
                    <p><Link href="/fabricators" className={allLink}>See who makes what</Link></p>
                    <ul className="mt-3 lg:mt-4 flex flex-wrap gap-2">
                        {data.brands.map((b) => (
                            <li key={b.href}>
                                <Link href={b.href} className="flex items-center min-h-[48px] px-4 bg-surface-card hover:bg-band hover:text-band-ink text-[18px] lg:text-[19px] font-semibold transition-colors">{b.name}</Link>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>

            <Newsletter wide />
        </Look>
    );
}
