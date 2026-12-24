import Link from '../ui/HoverPrefetchLink';
import type { Article } from '../../lib/articles';
import { CATEGORY_LABELS } from '../../lib/articles';
import { whole } from '../look/styles';
import ArticleArt from './ArticleArt';
import { formatArticleDate } from './date';

const kind = (a: Article) => (a.draft ? 'Draft' : CATEGORY_LABELS[a.category]);
const title = 'font-extrabold tracking-[-0.01em] text-balance group-hover:underline underline-offset-4 decoration-2';

/** The big one at the top of the list: picture over the words. */
export function FeaturedArticle({ article, image }: { article: Article; image?: string | null }) {
    return (
        <Link href={`/news/${article.slug}`} className="group flex flex-col bg-surface-card">
            <ArticleArt color={article.color} image={article.image || image} alt="" className="h-[210px] sm:h-[300px] lg:h-[320px]" sizes="(min-width: 1024px) 660px, 92vw" priority />
            <span className="flex flex-col px-5 lg:px-7 pt-4 lg:pt-6 pb-5 lg:pb-7">
                <span className="text-[17px] text-fg-secondary">{kind(article)}</span>
                <h3 className={`mt-1 text-[27px] lg:text-[34px] leading-[1.15] ${title}`}>{whole(article.title)}</h3>
                <span className="mt-2.5 lg:mt-3 leading-[1.5]">{article.description}</span>
                <span className="mt-3 text-[17px] text-fg-secondary">
                    {article.readMinutes} min read, {article.updated ? 'last edited' : 'published'} {formatArticleDate(article.updated || article.date)}
                </span>
            </span>
        </Link>
    );
}

/** One line of the list: picture on the left, words on the right. Phones leave the summary out. */
export function ArticleListItem({ article, image }: { article: Article; image?: string | null }) {
    return (
        <Link href={`/news/${article.slug}`} className="group flex items-stretch gap-4 lg:gap-6 py-4 lg:py-5 border-b border-line">
            <ArticleArt color={article.color} image={article.image || image} alt="" className="shrink-0 w-[112px] sm:w-[190px] min-h-[104px] sm:min-h-[140px]" sizes="190px" compact />
            <span className="min-w-0 self-center flex flex-col">
                <span className="text-[16px] lg:text-[17px] leading-[1.35] text-fg-secondary">{kind(article)}, {formatArticleDate(article.updated || article.date)}</span>
                <h3 className={`mt-0.5 text-[19px] lg:text-[23px] leading-[1.25] ${title}`}>{whole(article.title)}</h3>
                <span className="hidden sm:block mt-1.5 text-[17px] lg:text-[18px] leading-[1.45] text-fg-secondary">{article.description}</span>
            </span>
        </Link>
    );
}

/** Pinned box beside the list, above Rankings. */
export function PinnedArticle({ article }: { article: Article }) {
    return (
        <Link href={`/news/${article.slug}`} className="group flex flex-col px-5 lg:px-6 py-5 bg-surface-card">
            <h2 className={`text-[22px] leading-[1.25] ${title}`}>{article.title}</h2>
            <span className="mt-1.5 text-fg-secondary leading-[1.45]">{article.description}</span>
            <span className="mt-3 font-semibold text-link underline underline-offset-4 decoration-1 group-hover:text-fg">Read it, {article.readMinutes} minutes</span>
        </Link>
    );
}
