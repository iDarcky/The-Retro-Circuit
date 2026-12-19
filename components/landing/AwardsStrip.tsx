import Link from '../ui/HoverPrefetchLink';
import { ArrowRight } from 'lucide-react';
import { Trophy } from '../awards/Trophy';

/** A gold strip at the top of the homepage that leads to the year's awards (owner, 19 Dec 2026).
 * Gold is the awards page's own colour, the same as its Golden D-Pad slide. */
export default function AwardsStrip({ year, href }: { year: number; href: string }) {
    return (
        <div data-page="best" className="relative z-10 bg-page text-surface-page">
            <Link
                href={href}
                data-goatcounter-click={`home-awards-${year}-strip`}
                className="group max-w-[1200px] mx-auto h-11 px-5 md:px-12 flex items-center justify-between gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-surface-page"
            >
                <span className="flex items-center gap-2.5 min-w-0">
                    <Trophy className="w-[18px] h-5 shrink-0" />
                    <span className="truncate text-ds-label">
                        <span className="font-semibold"><span className="hidden sm:inline">The </span>Golden D-Pad Awards {year}</span>
                        <span className="hidden md:inline"> are out. Who won handheld of the year?</span>
                    </span>
                </span>
                <span className="shrink-0 inline-flex items-center gap-1.5 font-mono text-ds-label">
                    <span className="hidden sm:inline">See the winners</span>
                    <span className="sm:hidden">See who won</span>
                    <ArrowRight size={16} strokeWidth={2} aria-hidden className="motion-safe:group-hover:translate-x-0.5 motion-safe:transition-transform" />
                </span>
            </Link>
        </div>
    );
}
