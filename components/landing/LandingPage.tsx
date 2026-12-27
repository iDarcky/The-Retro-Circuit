import { preload } from 'react-dom';
import Link from '../ui/HoverPrefetchLink';
import './home.css';
import { loadHomeData } from './home-data';
import AwardsStrip from './AwardsStrip';
import FinderStart from './FinderStart';
import Guides from './Guides';
import HomeVs from './HomeVs';
import Shelf from './Shelf';
import { featuredAwards } from '../../lib/awards/badges';
import { Look } from '../look/Look';
import { bandLink, whole, WIDE } from '../look/styles';

/** In the order of the study of 27 Dec 2026: what sends people on comes first. Most of them come from
 *  a search for our name, so the first screen says what the site is and offers search, the Finder and
 *  the shelf; then the Finder's question, the guides, VS and the biggest brands. */
export default async function LandingPage() {
    const data = await loadHomeData();
    if (data.shelves[0]) preload(`/home/${data.shelves[0].scene}.png`, { as: 'image', fetchPriority: 'high' });

    // A gold strip leading to the year's awards: on previews now, on the live site once the
    // edition is live (the countdown first, then the winners; lib/awards/badges.ts).
    const awards = featuredAwards();

    return (
        <Look page="home" tone="violet" className="overflow-x-clip">
            {awards && <AwardsStrip year={awards.year} href={awards.href} opensAt={awards.opensAt} />}
            {data.shelves.length > 0 && <Shelf shelves={data.shelves} count={data.count} />}
            <FinderStart photos={data.answers} />
            <Guides guides={data.guides} />
            {data.pairs.length > 0 && <HomeVs pairs={data.pairs} />}
            <section aria-labelledby="home-brands" data-tone="cyan" data-scene="clouds" className="cp-band hb-band text-band-ink">
                <div className={`${WIDE} pt-11 lg:pt-24`}>
                    <h2 id="home-brands" className="home-title">Pick a brand</h2>
                    <p className="mt-2 lg:mt-4 lg:text-[22px]"><Link href="/fabricators" className={`${bandLink} inline-block py-2`}>See all {data.brandCount} brands</Link></p>
                    <ul className="hb mt-3 lg:mt-7">
                        {data.brands.map((b) => <li key={b.href}><Link href={b.href}>{whole(b.name)}</Link></li>)}
                    </ul>
                </div>
            </section>
        </Look>
    );
}
