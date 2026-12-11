import type { FC } from 'react';
import AffiliateDisclosure from '../console/swiss/AffiliateDisclosure';

/* "Links" on the console page (owner, 2026-12-07): plain links in groups (Shops,
 * Official, Reviews), no explanations. Empty groups are left out; with nothing to show
 * the whole section is. Shop links carry rel="sponsored" and the affiliate line. */

export interface LinkGroup {
    title: string;
    links: { url: string; label: string; sponsored?: boolean; kind?: 'official' | 'archived' }[];
}

const COLS: Record<number, string> = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' };

const ConsoleLinksSection: FC<{ groups: LinkGroup[]; product: string; price?: number | null; className?: string }> = ({ groups, product, price, className = '' }) => {
    const shown = groups.filter((g) => g.links.length > 0);
    if (shown.length === 0) return null;
    const hasShops = shown.some((g) => g.links.some((l) => l.sponsored));
    return (
        <section id="links" className={`scroll-mt-24 ${className}`} aria-labelledby="links-title">
            <div className="mb-6">
                <h2 id="links-title" className="font-pixel text-ds-title text-fg">Links</h2>
            </div>
            <div className={`grid grid-cols-1 ${COLS[shown.length] ?? 'md:grid-cols-3'} pl-px pt-px`}>
                {shown.map((g) => (
                    <div key={g.title} className="-ml-px -mt-px bg-surface-card border border-line p-5 min-w-0">
                        <h3 className="font-mono text-ds-caption text-fg-muted">{g.title}</h3>
                        <ul className="mt-3 space-y-2.5">
                            {g.links.map((l) => (
                                <li key={l.url} className="text-ds-body">
                                    <a
                                        href={l.url}
                                        target="_blank"
                                        rel={l.sponsored ? 'noopener noreferrer sponsored' : 'noopener noreferrer nofollow'}
                                        {...(l.sponsored
                                            ? { 'data-placement': 'console_links', 'data-product': product, 'data-price': price ?? undefined }
                                            // Official and review links (YouTube, written) are counted too, but never
                                            // as buy clicks: Insights shows them apart (owner, 2026-12-11).
                                            : { 'data-shop': 'no', 'data-product': product, 'data-placement': l.kind === 'official' ? 'console_official' : l.kind === 'archived' ? 'console_archived' : 'console_review' })}
                                        className="text-fg underline decoration-line underline-offset-4 hover:decoration-fg break-words"
                                    >
                                        {l.label}<span aria-hidden="true"> &#8599;</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
            {hasShops && <AffiliateDisclosure compact className="mt-3" />}
        </section>
    );
};

export default ConsoleLinksSection;
