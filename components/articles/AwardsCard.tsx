import { ArrowRight } from 'lucide-react';
import Link from '../ui/HoverPrefetchLink';
import { Trophy } from '../awards/Trophy';
import type { AwardsEdition } from '../../lib/awards/editions';
import ArticleArt from './ArticleArt';
import { formatArticleDate } from './date';

const awardCount = (e: AwardsEdition) => 1 + e.main.length + e.specials.length;

/** The year's awards in the News & Guides list, in the same shape as an article. Names no winner. */
export function AwardsListItem({ edition }: { edition: AwardsEdition }) {
    return (
        <Link
            href={`/awards/${edition.year}`}
            data-goatcounter-click={`news-awards-${edition.year}`}
            className="group grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)] border border-line bg-surface-card hover:border-fg-muted hover:-translate-y-0.5 motion-reduce:transform-none transition"
        >
            <ArticleArt color="#facc15" alt="" className="min-h-[150px] sm:min-h-[140px]">
                <Trophy className="absolute left-1/2 top-1/2 h-[96px] -translate-x-1/2 -translate-y-1/2" />
            </ArticleArt>
            <div className="px-5 py-4 flex flex-col gap-1.5">
                <span className="font-mono text-xs border px-2 py-0.5 w-fit text-page border-page">Awards</span>
                <h3 className="m-0 font-sans font-semibold text-[19px] leading-snug text-fg text-balance">
                    The Golden D-Pad Awards {edition.year}: who won handheld of the year?
                </h3>
                <p className="m-0 text-fg-secondary text-[15px] leading-relaxed">
                    {edition.tagline} Reveal the winners one by one.
                </p>
                <span className="font-mono text-xs text-fg-muted">
                    {awardCount(edition)} awards{edition.opensAt && ` · ${formatArticleDate(edition.opensAt.slice(0, 10))}`}
                </span>
            </div>
        </Link>
    );
}

/** One line under "Keep reading" at the end of an article. */
export function AwardsRow({ edition }: { edition: AwardsEdition }) {
    return (
        <Link
            href={`/awards/${edition.year}`}
            data-goatcounter-click={`article-awards-${edition.year}`}
            className="group mt-3 flex items-center gap-3 border border-line bg-surface-card p-4 hover:border-fg-muted transition-colors"
        >
            <Trophy className="shrink-0 w-7 h-8" />
            <span className="min-w-0 flex-1 font-semibold text-[15px]">
                <span className="block font-mono text-xs font-normal text-fg-muted mb-0.5">Awards</span>
                The Golden D-Pad Awards {edition.year}: who won handheld of the year?
            </span>
            <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-fg-muted group-hover:text-page transition-colors" />
        </Link>
    );
}
