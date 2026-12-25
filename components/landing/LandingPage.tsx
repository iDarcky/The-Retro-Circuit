import Link from '../ui/HoverPrefetchLink';
import './home.css';
import { loadHomeData } from './home-data';
import AwardsStrip from './AwardsStrip';
import Backs from './Backs';
import FinderStart from './FinderStart';
import Guides from './Guides';
import HomeVs from './HomeVs';
import Newsletter from './Newsletter';
import Shelf from './Shelf';
import { featuredAwards } from '../../lib/awards/badges';
import { Look } from '../look/Look';
import { bandLink, whole, WIDE } from '../look/styles';

export default async function LandingPage() {
    const data = await loadHomeData();

    // A gold strip leading to the year's awards: on previews now, on the live site once the
    // edition is live (the countdown first, then the winners; lib/awards/badges.ts).
    const awards = featuredAwards();

    return (
        <Look page="home" tone="violet" className="overflow-x-clip">
            <Backs>
            {awards && <AwardsStrip year={awards.year} href={awards.href} opensAt={awards.opensAt} />}
            {data.shelves.length > 0 && <Shelf shelves={data.shelves} count={data.count} />}
            <FinderStart photos={data.answers} />
            {data.pairs.length > 0 && <HomeVs pairs={data.pairs} />}
            <Guides guides={data.guides} />
            <section aria-labelledby="home-brands" data-tone="mint" className="cp-band hb-band bg-band text-band-ink">
                <div className={`${WIDE} py-12 lg:py-24`}>
                    <h2 id="home-brands" className="home-title">{data.brands.length} brands</h2>
                    <p className="mt-2 lg:mt-4 text-[19px] lg:text-[22px]"><Link href="/fabricators" className={`${bandLink} inline-block py-2`}>See who makes what</Link></p>
                    <ul className="hb mt-5 lg:mt-9">
                        {data.brands.map((b) => <li key={b.href}><Link href={b.href}>{whole(b.name)}</Link></li>)}
                    </ul>
                </div>
            </section>
            <Newsletter wide />
            </Backs>
        </Look>
    );
}
