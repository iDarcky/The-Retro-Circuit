import Newsletter from '../../../components/landing/Newsletter';
import Link from '../../../components/ui/HoverPrefetchLink';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { siteConfig } from '../../../config/site';
import { getArticle, getArticles, SERIES_LABELS, SERIES_MORE, CATEGORY_LABELS } from '../../../lib/articles';
import { fetchArticleConsoles } from '../../../lib/articles/consoles';
import PageHeader, { ARTICLE_GRID } from '../../../components/articles/PageHeader';
import ArticleToc from '../../../components/articles/ArticleToc';
import { AwardsRow } from '../../../components/articles/AwardsCard';
import ArticleBody, { hasQuickPicks } from '../../../components/articles/ArticleBody';
import { ReadingTracker } from '../../../components/analytics/ReadingTracker';
import { formatArticleDate } from '../../../components/articles/date';
import { openAwards } from '../../../lib/awards/badges';
import AffiliateDisclosure from '../../../components/console/swiss/AffiliateDisclosure';

export const revalidate = false;
// Articles are files in the repo, so every one is known at build time.
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
    return getArticles().map((a) => ({ slug: a.slug }));
}

async function coverImage(slug: string, explicit?: string): Promise<string | undefined> {
    if (explicit) return explicit;
    const map = await fetchArticleConsoles([slug]);
    return map.get(slug)?.image_url || undefined;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { slug } = await props.params;
    const article = getArticle(slug);
    if (!article) return { title: 'Article not found' };
    const image = article.cover ? await coverImage(article.cover, article.image) : article.image;

    return {
        title: { absolute: `${article.title} | The Retro Circuit` },
        description: article.description,
        alternates: { canonical: `/news/${article.slug}` },
        robots: article.draft ? { index: false, follow: false } : undefined,
        openGraph: {
            title: article.title,
            description: article.description,
            type: 'article',
            url: `${siteConfig.url}/news/${article.slug}`,
            publishedTime: article.date,
            modifiedTime: article.updated || article.date,
            images: [{ url: image || '/og-v2.png' }],
        },
        twitter: {
            card: 'summary_large_image',
            title: article.title,
            description: article.description,
            images: [image || '/og-v2.png'],
        },
    };
}

export default async function ArticlePage(props: Props) {
    const { slug } = await props.params;
    const article = getArticle(slug);
    if (!article) notFound();

    const consoles = await fetchArticleConsoles(article.consoles);
    const url = `${siteConfig.url}/news/${article.slug}`;
    const cover = article.image || (article.cover ? consoles.get(article.cover)?.image_url : undefined);
    const quick = hasQuickPicks(article);
    const toc = [...(quick ? [{ id: 'quick-picks', text: 'Quick picks' }] : []), ...article.headings];

    const others = getArticles().filter((a) => a.slug !== article.slug);
    const more = [
        ...others.filter((a) => article.series && a.series === article.series),
        ...others.filter((a) => !article.series || a.series !== article.series),
    ].slice(0, 3);

    const awards = openAwards();

    const listed = article.consoles.map((s) => consoles.get(s)).filter(Boolean);
    // "Best retro gifts | under $100": the part after the bar gets the page colour.
    const [headLead, headAccent] = article.headline.includes('|')
        ? article.headline.split('|').map((s) => s.trim())
        : ['', article.headline];
    const seriesLabel = article.series ? SERIES_LABELS[article.series] : undefined;

    const jsonLd: any[] = [
        {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: article.title,
            description: article.description,
            datePublished: article.date,
            dateModified: article.updated || article.date,
            mainEntityOfPage: url,
            url,
            image: cover ? [cover] : undefined,
            author: { '@type': 'Organization', name: article.author, url: siteConfig.url },
            publisher: { '@type': 'Organization', name: 'The Retro Circuit', url: siteConfig.url },
        },
        {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'News & Guides', item: `${siteConfig.url}/news` },
                { '@type': 'ListItem', position: 2, name: article.title, item: url },
            ],
        },
    ];
    if (article.category === 'guide' && listed.length > 0) {
        jsonLd.push({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: article.title,
            numberOfItems: listed.length,
            itemListElement: listed.map((c, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: [c!.manufacturer?.name, c!.name].filter(Boolean).join(' '),
                url: `${siteConfig.url}/consoles/${c!.slug}`,
            })),
        });
    }
    if (article.faq.length > 0) {
        jsonLd.push({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: article.faq.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
        });
    }

    return (
        <div data-page="news" className="w-full bg-surface-page min-h-screen text-fg font-sans">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            {article.draft && (
                <div className="bg-page text-black font-mono text-sm text-center py-2 px-4">
                    Draft: only visible on preview links, not on the live site.
                </div>
            )}

            <PageHeader
                small
                lead={headLead}
                accent={headAccent}
                sub={article.description}
                above={
                    <nav aria-label="Breadcrumb" className="mb-5 font-mono text-[13px] text-fg-muted">
                        <Link href="/news" className="hover:text-page transition-colors">News &amp; Guides</Link>
                        <span className="mx-2">/</span>
                        <span>{seriesLabel || CATEGORY_LABELS[article.category]}</span>
                    </nav>
                }
            >
                <div className="flex flex-wrap gap-x-5 gap-y-1 mt-5 font-mono text-[13px] text-fg-muted">
                    <span>By {article.author}</span>
                    <span>
                        {article.updated ? `Last edited ${formatArticleDate(article.updated)}` : formatArticleDate(article.date)}
                    </span>
                    <span>{article.readMinutes} min read</span>
                </div>
                {toc.length > 1 && <ArticleToc headings={toc} variant="inline" />}
            </PageHeader>

            <div className={`max-w-[1064px] mx-auto px-4 md:px-8 pt-8 lg:pt-10 pb-20 ${ARTICLE_GRID}`}>
                <article className="min-w-0">
                    <ArticleBody article={article} consoles={consoles} />
                    <ReadingTracker />

                    {listed.length > 0 && <AffiliateDisclosure className="mt-10" />}

                    <Newsletter
                        inline
                        source={`guide:${article.slug}`}
                        title="Get the deals email"
                        blurb="Price drops on the handhelds in our guides, plus new releases, once a month. No spam, unsubscribe any time."
                    />

                    {more.length > 0 && (
                        <section className="mt-14">
                            <h2 className="font-sans font-bold text-[26px] text-fg mb-4">
                                {article.series && more.some((a) => a.series === article.series) ? (SERIES_MORE[article.series] ?? 'Keep reading') : 'Keep reading'}
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {more.map((a) => (
                                    <Link
                                        key={a.slug}
                                        href={`/news/${a.slug}`}
                                        className="border border-line bg-surface-card p-4 font-semibold text-[15px] hover:border-fg-muted transition-colors"
                                    >
                                        <span className="block font-mono text-xs font-normal text-fg-muted mb-1.5">{CATEGORY_LABELS[a.category]}</span>
                                        {a.title}
                                    </Link>
                                ))}
                            </div>
                            {awards && <AwardsRow edition={awards} />}
                        </section>
                    )}
                </article>

                {toc.length > 1 ? <ArticleToc headings={toc} variant="side" /> : <div className="hidden lg:block" />}
            </div>
        </div>
    );
}
