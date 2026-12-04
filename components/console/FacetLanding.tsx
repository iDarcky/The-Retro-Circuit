import { notFound } from 'next/navigation';
import Link from '../ui/HoverPrefetchLink';
import type { Metadata } from 'next';

/**
 * The facet landing page body, shared by /consoles/chip, /consoles/os and
 * /consoles/vendor.
 *
 * These used to be one route, `app/consoles/[facet]/[value]`, sitting beside
 * `app/consoles/[slug]`. Next.js forbids two dynamic segments with different names at
 * the same position — "You cannot use different slug names for the same dynamic path
 * ('facet' !== 'slug')" — and it threw that at request time across the whole /consoles
 * tree, the homepage and /arena.
 *
 * `chip`, `os` and `vendor` are literal strings, so making them static segments removes
 * the conflict and keeps every URL byte-identical. Adding a fourth facet means adding a
 * folder here as well as an entry in lib/config/facets.ts — the cost of the fix, and
 * cheap against a site-wide 500.
 *
 * Since Dec 2026 they share the best-of layout (components/bestof/RankedPage): a top
 * pick and a scoreboard ranked by Circuit Score, instead of a grid sorted by price.
 */
import { FACETS, getFacet, fetchFacetValues, type FacetDef } from '../../lib/config/facets';
import { fetchAllConsoles } from '../../app/actions/consoles';
import { toRankItem, byScoreThenPrice } from '../../lib/bestof/rank';
import RankedPage from '../bestof/RankedPage';

/** Published consoles with any configuration matching this facet value. */
async function fetchMatches(facet: FacetDef, value: string) {
    const consoles = await fetchAllConsoles();
    let label = '';
    const matched = consoles.filter((c) => {
        for (const v of ((c as any).variants || []) as any[]) {
            const raw = String(v?.[facet.column] ?? '').trim();
            if (raw && facet.toParam(raw) === value) {
                label ||= facet.toLabel(raw);
                return true;
            }
        }
        return false;
    });
    const items = matched.map((c) => toRankItem(c)).sort(byScoreThenPrice);
    return { items, label };
}

export async function facetMetadata(facetSlug: string, value: string): Promise<Metadata> {
    const facet = getFacet(facetSlug);
    if (!facet) return { title: 'Not found | The Retro Circuit' };
    try {
        const { items, label } = await fetchMatches(facet, value);
        if (items.length === 0) return { title: 'Not found | The Retro Circuit' };
        return {
            title: `${facet.title(label)} | The Retro Circuit`,
            description: facet.description(label, items.length),
            alternates: { canonical: `/consoles/${facetSlug}/${value}` },
        };
    } catch {
        return { title: 'The Retro Circuit' };
    }
}

const OTHERS: Record<string, string> = { chip: 'Other chips', os: 'Other operating systems', vendor: 'Other chip makers' };

export const FACET_NAME: Record<string, string> = { chip: 'Chip', os: 'Operating system', vendor: 'Chip maker' };

export default async function FacetLanding({ facetSlug, value }: { facetSlug: string; value: string }) {
    const facet = getFacet(facetSlug);
    if (!facet) notFound();

    const { items, label } = await fetchMatches(facet, value);
    if (items.length === 0) notFound();

    // Sibling values, so each page links onward rather than being a leaf.
    const siblings = (await fetchFacetValues(facet)).filter(v => v.param !== value).slice(0, 16);
    const [lead, accent] = facet.h1(label);
    const top = items[0];
    const cheapest = items.filter(i => i.price !== null).sort((a, b) => a.price! - b.price!)[0];

    return (
        <RankedPage
            page="vault"
            crumbs={[{ href: '/consoles', label: 'Consoles' }, { label: FACET_NAME[facet.slug] ?? facet.label }, { label }]}
            lead={lead}
            accent={accent}
            intro={facet.description(label, items.length)}
            items={items}
            how={[
                { title: 'It has to match', text: `Every published handheld with ${label} inside, in any configuration.` },
                { title: 'Circuit Score', text: 'What it plays, how well it plays it and how it feels, from our own emulation grades.' },
                { title: 'Price breaks ties', text: 'When two handhelds score the same, the cheaper one ranks higher.' },
            ]}
            faqs={[
                ...(top ? [{ q: `What's the best ${label} handheld?`, a: `The ${top.brand} ${top.name}${top.score !== null ? `, with a Circuit Score of ${top.score}` : ''}.` }] : []),
                ...(cheapest && cheapest.id !== top?.id ? [{ q: `What's the cheapest ${label} handheld?`, a: `The ${cheapest.brand} ${cheapest.name} at $${cheapest.price}.` }] : []),
            ]}
            extra={
                <>
                    {siblings.length > 0 && (
                        <section aria-labelledby="siblings" className="mt-14">
                            <h2 id="siblings" className="font-pixel text-ds-title text-fg mb-6">{OTHERS[facet.slug] ?? 'Others'}</h2>
                            <div className="flex flex-wrap gap-2">
                                {siblings.map(sib => (
                                    <Link key={sib.param} href={`/consoles/${facet.slug}/${sib.param}`}
                                        className="flex items-baseline gap-2 border border-line bg-surface-card px-3 py-2 text-ds-label text-fg-secondary hover:bg-surface-raised hover:text-fg transition-colors">
                                        {sib.label}
                                        <span className="font-mono text-ds-caption text-fg-muted tabular-nums">{sib.count}</span>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}
                    <section aria-labelledby="browse" className="mt-14">
                        <h2 id="browse" className="font-pixel text-ds-title text-fg mb-6">Browse by</h2>
                        <div className="flex flex-wrap gap-2">
                            {FACETS.filter(f => f.slug !== facet.slug).map(f => (
                                <Link key={f.slug} href="/consoles#browse-by"
                                    className="border border-line bg-surface-card px-3 py-2 text-ds-label text-fg-secondary hover:bg-surface-raised hover:text-fg transition-colors">
                                    {FACET_NAME[f.slug] ?? f.label}
                                </Link>
                            ))}
                        </div>
                    </section>
                </>
            }
        />
    );
}
