import Link from '../../components/ui/HoverPrefetchLink';
import type { Metadata } from 'next';
import { siteConfig } from '../../config/site';
import { BEST_OF_COLLECTIONS } from '../../lib/bestof/collections';
import { getArticles } from '../../lib/articles';
import { fetchArticleConsoles } from '../../lib/articles/consoles';
import { Band, Look } from '../../components/look/Look';
import PixelScene from '../../components/look/PixelScene';
import { COLUMN, h2, whole } from '../../components/look/styles';
import { ArticleListItem, FeaturedArticle, PinnedArticle } from '../../components/articles/ArticleCard';

// Rebuilt once a day so cover photos follow console edits. One regeneration a day for one page.
export const revalidate = 86400;

export const metadata: Metadata = {
    title: { absolute: 'News & Buying Guides for Retro Handhelds | The Retro Circuit' },
    description:
        'Quick news, buying guides and always-updated rankings for retro handhelds. Every pick links to full specs, prices and comparisons.',
    alternates: { canonical: '/news' },
    openGraph: {
        title: 'News & Guides | The Retro Circuit',
        description: 'Buying guides, gift guides and news on retro handhelds.',
        type: 'website',
        images: ['/og-v2.png'],
    },
};


export default async function NewsPage() {
    const articles = getArticles();
    // Newest first. The article marked `featured` gets the big card; everything else follows.
    // Pinned articles (like how the Circuit Score works) sit in the sidebar, above Rankings.
    const pinned = articles.filter((a) => a.pinned);
    const feed = articles.filter((a) => !a.pinned);
    const featured = feed.find((a) => a.featured) ?? feed[0];
    const rest = feed.filter((a) => a !== featured);

    const covers = await fetchArticleConsoles(articles.map((a) => a.cover || ''));
    const coverOf = (slug?: string) => (slug ? covers.get(slug)?.image_url : undefined);

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'News & Guides',
        description: 'Buying guides, gift guides and news on retro handhelds.',
        url: `${siteConfig.url}/news`,
        mainEntity: {
            '@type': 'ItemList',
            itemListElement: [
                ...articles.filter((a) => !a.draft).map((a) => `/news/${a.slug}`),
                ...BEST_OF_COLLECTIONS.map((c) => `/best/${c.slug}`),
            ].map((path, i) => ({ '@type': 'ListItem', position: i + 1, url: `${siteConfig.url}${path}` })),
        },
    };

    return (
        <Look page="news" tone="peach" className="pb-10 lg:pb-16">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            <Band
                title="News & Guides"
                lead="Quick signals, buying guides and rankings for retro handhelds."
                art={<PixelScene name="paper" className="lg:mr-6" />}
            />

            {/* Computers: articles left, pinned and rankings in a column that stays in view.
                Phones: articles, then pinned and rankings. */}
            <div className={`${COLUMN} pt-9 lg:pt-14 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start gap-10 lg:gap-14`}>
                {featured ? (
                    <section id="latest" aria-labelledby="latest-title" className="min-w-0 scroll-mt-6">
                        <h2 id="latest-title" className={`${h2} mb-5 lg:mb-6`}>Latest</h2>
                        <FeaturedArticle article={featured} image={coverOf(featured.cover)} />
                        {rest.length > 0 && (
                            <div className="flex flex-col mt-1 lg:mt-2">
                                {rest.map((a) => <ArticleListItem key={a.slug} article={a} image={coverOf(a.cover)} />)}
                            </div>
                        )}
                    </section>
                ) : (
                    <p>Nothing here yet.</p>
                )}

                <aside className="flex flex-col gap-10 lg:gap-9 lg:sticky lg:top-8 lg:pt-[60px]">
                    {pinned.map((a) => <PinnedArticle key={a.slug} article={a} />)}
                    <section id="rankings" aria-labelledby="rankings-title" className="scroll-mt-6">
                        <h2 id="rankings-title" className="text-[24px] leading-[1.25] font-extrabold">Rankings</h2>
                        <p className="mt-1 text-[17px] leading-[1.45] text-fg-secondary">Update automatically as new handhelds arrive.</p>
                        <ul className="mt-3 border-t border-line">
                            {BEST_OF_COLLECTIONS.map((c) => (
                                <li key={c.slug} className="border-b border-line">
                                    <Link href={`/best/${c.slug}`} className="flex items-center min-h-[50px] py-2 leading-[1.35] text-link hover:text-fg hover:underline underline-offset-4">{whole(c.title)}</Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                </aside>
            </div>
        </Look>
    );
}
