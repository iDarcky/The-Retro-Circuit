import Newsletter from '../../../components/landing/Newsletter';
import Link from '../../../components/ui/HoverPrefetchLink';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { siteConfig } from '../../../config/site';
import { getArticle, getArticles, SERIES_LABELS, SERIES_MORE, CATEGORY_LABELS } from '../../../lib/articles';
import { fetchArticleConsoles } from '../../../lib/articles/consoles';
import ArticleToc from '../../../components/articles/ArticleToc';
import ArticleBody, { hasQuickPicks } from '../../../components/articles/ArticleBody';
import { formatArticleDate } from '../../../components/articles/date';
import { Band, Look } from '../../../components/look/Look';
import { COLUMN, h2, whole } from '../../../components/look/styles';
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

    const listed = article.consoles.map((s) => consoles.get(s)).filter(Boolean);
    // "Best retro gifts | under $100": the bar marked where the title changed colour. It reads as one now.
    const headline = article.headline.split('|').map((s) => s.trim()).join(' ');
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
        <Look page="news" tone="peach" className="pb-10 lg:pb-16">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            {article.draft && (
                <p className="px-5 py-2.5 border-b border-line text-center text-[17px]">Draft: only visible on preview links, not on the live site.</p>
            )}

            <Band
                crumbs={[{ label: 'News & Guides', href: '/news' }, { label: seriesLabel || CATEGORY_LABELS[article.category] }]}
                title={whole(headline)}
                lead={article.description}
                artCentered
                art={cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" decoding="async" fetchPriority="high" className="block h-[170px] w-[240px] lg:h-[260px] lg:w-[320px] object-contain mb-7 lg:mb-12" />
                ) : undefined}
            >
                <p className="mt-4 lg:mt-5 flex flex-wrap gap-x-6 gap-y-0.5 text-[17px] text-band-soft">
                    <span>By {article.author}</span>
                    <span>{article.updated ? `Last edited ${formatArticleDate(article.updated)}` : formatArticleDate(article.date)}</span>
                    <span>{article.readMinutes} min read</span>
                </p>
            </Band>

            <div className={`${COLUMN} lg:grid lg:grid-cols-[minmax(0,720px)_minmax(0,1fr)] lg:gap-20`}>
                <article className="min-w-0">
                    {toc.length > 1 && <ArticleToc headings={toc} variant="inline" />}
                    <div className="pt-8 lg:pt-14 text-[19px] leading-[1.6] lg:text-[20px] lg:leading-[1.65]">
                        <ArticleBody article={article} consoles={consoles} />
                    </div>

                    {listed.length > 0 && <AffiliateDisclosure className="mt-10 !font-read !text-[16px]" />}

                    <Newsletter
                        inline
                        source={`guide:${article.slug}`}
                        title="Get the deals email"
                        blurb="Price drops on the handhelds in our guides, plus new releases, once a month. No spam, unsubscribe any time."
                    />

                    {more.length > 0 && (
                        <section className="mt-12 lg:mt-16">
                            <h2 className={`${h2} mb-4`}>
                                {article.series && more.some((a) => a.series === article.series) ? (SERIES_MORE[article.series] ?? 'Keep reading') : 'Keep reading'}
                            </h2>
                            <ul className="border-t border-line">
                                {more.map((a) => (
                                    <li key={a.slug} className="border-b border-line">
                                        <Link href={`/news/${a.slug}`} className="group block py-4 leading-[1.35]">
                                            <span className="block text-[17px] text-fg-secondary">{CATEGORY_LABELS[a.category]}</span>
                                            <span className="text-[20px] font-bold text-link group-hover:text-fg group-hover:underline underline-offset-4">{whole(a.title)}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </article>

                {toc.length > 1 && <div className="hidden lg:block pt-[62px]"><ArticleToc headings={toc} variant="side" /></div>}
            </div>
        </Look>
    );
}
