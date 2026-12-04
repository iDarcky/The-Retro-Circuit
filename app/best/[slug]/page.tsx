import { siteConfig } from '../../../config/site';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { fetchAllConsoles } from '../../../app/actions/consoles';
import { BEST_OF_COLLECTIONS, getCollection, selectForCollection } from '../../../lib/bestof/collections';
import RankedPage, { type Faq } from '../../../components/bestof/RankedPage';
import type { RankItem } from '../../../lib/bestof/rank';

export const revalidate = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
    return BEST_OF_COLLECTIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { slug } = await props.params;
    const collection = getCollection(slug);
    if (!collection) return { title: 'Guide not found | The Retro Circuit' };

    return {
        title: { absolute: `${collection.title} (${new Date().getFullYear()}) | The Retro Circuit` },
        description: collection.description,
        alternates: { canonical: `/best/${collection.slug}` },
        openGraph: { title: collection.title, description: collection.description, type: 'article' },
    };
}

const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

/** Questions answered from the list itself, so they stay true as it changes. */
function faqsFor(items: RankItem[], system?: { label: string } | null): Faq[] {
    const out: Faq[] = [];
    const top = items[0];
    if (top) {
        out.push({
            q: `What's the best pick${system ? ` for ${system.label}` : ''}?`,
            a: `The ${top.brand} ${top.name}${top.score !== null ? `, with a Circuit Score of ${top.score}` : ''}${top.price !== null ? ` at ${money(top.price)}` : ''}.`,
        });
    }
    const priced = items.filter((i) => i.price !== null && (!system || i.grade === 'Great' || i.grade === 'Perfect'));
    const cheapest = priced.sort((a, b) => a.price! - b.price!)[0];
    if (cheapest && cheapest.id !== top?.id) {
        out.push({
            q: system ? `What's the cheapest handheld that plays ${system.label} well?` : 'What is the cheapest one here?',
            a: `The ${cheapest.brand} ${cheapest.name} at ${money(cheapest.price!)}${system && cheapest.grade ? `, graded ${cheapest.grade} for ${system.label}` : ''}${cheapest.score !== null ? ` with a Circuit Score of ${cheapest.score}` : ''}.`,
        });
    }
    out.push({
        q: 'How often does this list change?',
        a: 'Whenever a handheld is added or its specs, grades or price change. Nobody pays to be on it.',
    });
    return out;
}

export default async function BestOfPage(props: Props) {
    const { slug } = await props.params;
    const collection = getCollection(slug);
    if (!collection) notFound();

    let consoles: any[] = [];
    try {
        consoles = await fetchAllConsoles();
    } catch (error) {
        console.warn('Build warning: best-of page could not load consoles.', error);
    }

    const items = selectForCollection(collection, consoles, 10);
    const faqs = faqsFor(items, collection.system);
    const sys = collection.system?.label;

    const jsonLd = [
        {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: collection.title,
            description: collection.description,
            url: `${siteConfig.url}/best/${collection.slug}`,
            numberOfItems: items.length,
            itemListElement: items.map((c, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: [c.brand, c.name].filter(Boolean).join(' '),
                url: `${siteConfig.url}/consoles/${c.slug}`,
            })),
        },
        {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        },
    ];

    const updated = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <RankedPage
                crumbs={[{ href: '/news', label: 'News & Guides' }, { href: '/news#rankings', label: 'Rankings' }, { label: collection.shortLabel }]}
                lead={collection.h1[0]}
                accent={collection.h1[1]}
                intro={collection.description}
                meta={[`Updated ${updated}`]}
                items={items}
                system={sys}
                how={[
                    sys
                        ? { title: 'It has to run it', text: `Only handhelds graded Playable or better for ${sys} make the list.` }
                        : { title: 'It has to fit', text: `Only handhelds that match this page (${collection.shortLabel.toLowerCase()}) make the list.` },
                    { title: 'Circuit Score', text: 'What it plays, how well it plays it and how it feels, from our own emulation grades.' },
                    { title: 'Price breaks ties', text: 'When two scores are within 2 points, the cheaper handheld ranks higher.' },
                ]}
                faqs={faqs}
            />
        </>
    );
}
