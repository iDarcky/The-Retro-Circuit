import Link from '../ui/HoverPrefetchLink';
import { loadHomeData } from './home-data';
import JustAdded from './JustAdded';
import Bit from '../brand/Bit';
import HeroBackground from './HeroBackground';
import HomeBento from './HomeBento';
import Newsletter from './Newsletter';
import AwardsStrip from './AwardsStrip';
import { featuredAwards } from '../../lib/awards/badges';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500';

/** The four signal colours set out like a controller's face buttons: the page's small mark.
 * Square, in the same four colours as the logo in the header (DesktopHeader FaceButtons). */
function FaceButtons() {
    const dot = 'w-[9px] h-[9px]';
    return (
        <span aria-hidden className="inline-grid grid-cols-3 gap-[2px] motion-safe:animate-[faceTurn_6s_cubic-bezier(.5,1.8,.5,1)_infinite]">
            <span /><span className={`${dot} bg-[#8b5cf6]`} /><span />
            <span className={`${dot} bg-[#22d3ee]`} /><span /><span className={`${dot} bg-[#ef4444]`} />
            <span /><span className={`${dot} bg-[#fb923c]`} /><span />
        </span>
    );
}

export default async function LandingPage() {
    const data = await loadHomeData();
    // Twelve handhelds spread across the catalogue, so the backdrop shows a mix of shapes.
    const withImg = data.all.filter((d) => d.image);
    const step = Math.max(1, Math.floor(withImg.length / 12));
    const sprites = withImg.filter((_, i) => i % step === 0).slice(0, 12).map((d) => ({ slug: d.slug, image: d.image! }));

    // A gold strip leading to the year's awards: on previews now, on the live site once the
    // edition is live (the countdown first, then the winners; lib/awards/badges.ts).
    const awards = featuredAwards();

    return (
        <main data-page="home" className="bg-surface-page min-h-screen text-fg font-sans">
            {awards && <AwardsStrip year={awards.year} href={awards.href} opensAt={awards.opensAt} />}
            {/* Hero: fills the first screen and ends in the "Just added" strip (less the awards strip's 2.75rem when it shows) */}
            <header className={`relative flex flex-col overflow-hidden ${awards ? 'min-h-[calc(100svh/var(--zoom,1)-6.25rem)] md:min-h-[calc(100svh/var(--zoom,1)-6.875rem)]' : 'min-h-[calc(100svh/var(--zoom,1)-3.5rem)] md:min-h-[calc(100svh/var(--zoom,1)-4.125rem)]'}`}>
                <HeroBackground sprites={sprites} />

                <div className="relative flex-1 flex items-center px-5 md:px-12 py-12 md:py-16">
                    <div className="w-full max-w-[1200px] mx-auto grid md:grid-cols-[1fr_auto] items-center gap-10 md:gap-16">
                        {/* Phones: everything centred (owner, 2026-12-06). md and up: left-aligned as before. */}
                        <div className="text-center md:text-left">
                            <div className="mb-6 flex justify-center md:block"><FaceButtons /></div>
                            <h1 className="font-pixel text-[26px] sm:text-[40px] lg:text-[52px] xl:text-[60px] leading-[1.25] text-fg">
                                Welcome to<br />the{' '}
                                <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">Circuit</span>
                                <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
                            </h1>
                            <p className="mt-6 text-xl md:text-3xl font-semibold tracking-[-0.02em] text-text-secondary">
                                Every handheld. <span className="text-white">Every spec.</span>
                            </p>
                            <div className="mt-10 mx-auto md:mx-0 flex flex-col sm:flex-row items-stretch sm:items-center sm:justify-center md:justify-start gap-3 sm:gap-6 max-w-[320px] sm:max-w-none">
                                {/* Purple, with the corner brackets that grow into a frame on hover (as on the live site) */}
                                <span className="relative group inline-flex">
                                    <span aria-hidden className="absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-violet-500 transition-[width,height,border-color] duration-500 group-hover:w-[calc(100%+12px)] group-hover:h-[calc(100%+12px)] group-hover:border-violet-300" />
                                    <span aria-hidden className="absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-violet-500 transition-[width,height,border-color] duration-500 group-hover:w-[calc(100%+12px)] group-hover:h-[calc(100%+12px)] group-hover:border-violet-300" />
                                    <Link href="/consoles" className={`hero-cta relative w-full text-center bg-violet-600 text-white font-mono text-sm px-7 py-3.5 hover:brightness-110 transition-[filter] ${focus}`}>
                                        Browse handhelds
                                    </Link>
                                </span>
                                <Link href="/arena" className={`text-center font-mono text-sm text-fg px-7 py-3.5 border border-fg-muted hover:bg-fg hover:text-surface-page transition-colors ${focus}`}>
                                    Compare two
                                </Link>
                            </div>
                        </div>

                        {/* Bit offers the Finder */}
                        <Link href="/finder" className={`group flex items-end justify-center md:flex-col md:items-center gap-3 md:gap-5 ${focus}`}>
                            <span className="relative order-2 md:order-1 bg-white text-black font-pixel text-[9px] md:text-[11px] leading-relaxed max-w-[220px] md:max-w-[300px] px-3 py-2 md:px-4 md:py-3 mb-8 md:mb-0 group-hover:bg-violet-500 group-hover:text-white transition-colors">
                                Not sure which to buy? Answer 8 quick questions to find out.
                                {/* stepped pixel tail, pointing at Bit */}
                                <span className="absolute w-2 h-2 bg-inherit -left-2 bottom-3 md:left-1/2 md:-bottom-2" />
                                <span className="absolute w-2 h-2 bg-inherit -left-4 bottom-1 md:left-[calc(50%-8px)] md:-bottom-4" />
                            </span>
                            <span className="order-1 md:order-2 md:hidden"><Bit size={110} /></span>
                            <span className="order-1 md:order-2 hidden md:block"><Bit size={280} /></span>
                        </Link>
                    </div>
                </div>

                {data.newest.length > 0 && <div className="relative bg-surface-page"><JustAdded devices={data.newest} /></div>}
            </header>

            <HomeBento data={data} />

            <Newsletter />

            <div className="h-20 md:h-32" />
        </main>
    );
}
