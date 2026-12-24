import Section from './Section';

export interface Review { url: string; who: string; title: string | null; video: boolean }

/** Reviews picked by hand in the admin. Plain links, counted apart from buy clicks. */
export default function ReviewsSection({ reviews, product }: { reviews: Review[]; product: string }) {
    if (reviews.length === 0) return null;
    return (
        <Section id="reviews" title="Reviews">
            <ul className="border-b border-line">
                {reviews.map((r) => (
                    <li key={r.url} className="border-t border-line">
                        <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" data-shop="no" data-product={product} data-placement="console_review" className="group flex items-center gap-4 py-4 leading-[1.35] text-fg">
                            <span aria-hidden="true" className="shrink-0 flex items-center justify-center w-11 h-11 bg-surface-card text-link">
                                <svg viewBox="0 0 10 10" shapeRendering="crispEdges" fill="currentColor" className="w-5 h-5">
                                    <path d={r.video ? 'M2 1h2v1h2v1h2v1h1v2H8v1H6v1H4v1H2z' : 'M1 1h8v2H1zM1 4h8v2H1zM1 7h5v2H1z'} />
                                </svg>
                            </span>
                            <span className="min-w-0">
                                <span className="block text-[19px] font-bold group-hover:underline underline-offset-4">{r.title || (r.video ? 'Video review' : 'Written review')}</span>
                                <span className="block mt-0.5 text-[17px] text-fg-secondary">{r.who}{r.title ? (r.video ? ', video' : ', article') : ''}</span>
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
        </Section>
    );
}
