import Link from '../ui/HoverPrefetchLink';
import type { ReactNode } from 'react';
import { buttonClass } from '../ds';
import { ReadingTracker } from '../analytics/ReadingTracker';
import ShopButtons from '../shop/ShopButtons';
import type { RankItem } from '../../lib/bestof/rank';

/* A ranked buying page: breadcrumb, title, top-pick card, a scoreboard of the rest,
 * how we rank, questions, the Finder. Used by /best/* and the chip, OS and chip-maker
 * pages, so all of them read as one kind of page. Yellow, the "best" page colour. */

export interface Crumb { href?: string; label: string }
export interface Faq { q: string; a: string }

const GRADE_TONE: Record<string, string> = {
    Perfect: 'text-status-success',
    Great: 'text-status-success',
    Playable: 'text-status-warning',
    Struggles: 'text-status-error',
    Unplayable: 'text-status-error',
};

const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

function Grade({ system, grade }: { system?: string | null; grade: string | null }) {
    if (!system || !grade) return null;
    return (
        <span className="font-mono text-ds-caption text-fg-muted">
            {system} <span className={`border border-line px-1.5 ${GRADE_TONE[grade] ?? 'text-fg-secondary'}`}>{grade}</span>
        </span>
    );
}

function Thumb({ src, alt, big = false }: { src: string | null; alt: string; big?: boolean }) {
    return (
        <div className={`bg-surface-raised border border-line grid place-items-center ${big ? 'h-full min-h-[220px]' : 'w-16 h-12'}`}>
            {src ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={src} alt={big ? alt : ''} loading={big ? 'eager' : 'lazy'} decoding="async"
                    className={big ? 'max-h-[180px] max-w-[80%] object-contain' : 'max-h-[85%] max-w-[85%] object-contain'} />
            ) : (
                <span className="font-pixel text-ds-caption text-fg-muted" aria-hidden>?</span>
            )}
        </div>
    );
}

/* Each row names its shops as small links, so you can see where it is sold. */
function ShopLinks({ item }: { item: RankItem }) {
    if (item.shops.length === 0) return null;
    return (
        <span className="flex items-center gap-2 font-mono text-ds-caption whitespace-nowrap">
            {item.shops.map((s, i) => (
                <span key={s.url} className="flex items-center gap-2">
                    {i > 0 && <span aria-hidden className="text-fg-muted">·</span>}
                    <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        data-placement="best_of"
                        data-product={item.name}
                        data-price={item.price ?? undefined}
                        className={`text-fg-secondary hover:text-fg underline underline-offset-4 ${s.confidence === 'direct' ? 'decoration-line' : 'decoration-dashed decoration-line-strong'}`}
                    >
                        {s.confidence === 'direct' ? s.vendor : `Search ${s.vendor}`}
                    </a>
                </span>
            ))}
        </span>
    );
}

export default function RankedPage({
    crumbs, lead, accent, intro, meta, items, system, how, faqs, emptyText, extra, page = 'best',
}: {
    crumbs: Crumb[];
    lead: string;
    accent: string;
    intro: ReactNode;
    meta?: string[];
    items: RankItem[];
    /** Short system name, when the page is about one ("PS2"). */
    system?: string | null;
    how: { title: string; text: string }[];
    faqs: Faq[];
    emptyText?: string;
    /** Anything page-specific under the questions, e.g. sibling chips. */
    extra?: ReactNode;
    /** Page colour: yellow for best-of, cyan for the console facet pages. */
    page?: 'best' | 'vault';
}) {
    const [top, ...rest] = items;
    const topLines = top ? (top.pros.length ? top.pros.slice(0, 3) : top.facts) : [];

    return (
        <div data-page={page} className="w-full min-h-screen bg-surface-page text-fg pb-24">
            <div className="max-w-[1064px] mx-auto px-4 md:px-8">
                <nav aria-label="Breadcrumb" className="pt-8 md:pt-10 font-mono text-ds-caption text-fg-muted">
                    <ol className="flex flex-wrap items-center gap-1.5">
                        {crumbs.map((c, i) => (
                            <li key={c.label} className="flex items-center gap-1.5" aria-current={i === crumbs.length - 1 ? 'page' : undefined}>
                                {i > 0 && <span aria-hidden>/</span>}
                                {c.href ? <Link href={c.href} className="hover:text-page transition-colors">{c.label}</Link> : <span className="text-fg-secondary">{c.label}</span>}
                            </li>
                        ))}
                    </ol>
                </nav>

                <header className="pt-5 pb-2">
                    <h1 className="font-pixel text-ds-display-sm md:text-ds-display text-fg text-balance">
                        {lead}{' '}
                        <span className="bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent">{accent}</span>
                        <span aria-hidden="true" className="ds-cursor text-page-2">_</span>
                    </h1>
                    <div className="mt-4 max-w-[62ch] text-ds-body-lg text-fg-secondary">{intro}</div>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-ds-caption text-fg-muted">
                        <span>{items.length} handheld{items.length === 1 ? '' : 's'}</span>
                        {meta?.map((m) => <span key={m}>{m}</span>)}
                        <a href="#how" className="text-page hover:text-fg transition-colors">How we rank</a>
                    </div>
                </header>

                {!top ? (
                    <p className="mt-10 border border-line bg-surface-card p-6 text-ds-body text-fg-muted">
                        {emptyText ?? 'No handhelds match yet. This page fills in as the catalogue grows.'}
                    </p>
                ) : (
                    <>
                        {/* Top pick */}
                        <section aria-label="Top pick" className="mt-8 grid md:grid-cols-[300px_minmax(0,1fr)] border border-line bg-surface-card">
                            <div className="relative border-b md:border-b-0 md:border-r border-line">
                                <Thumb src={top.image} alt={`${top.brand} ${top.name}`.trim()} big />
                                <span className="absolute top-3 left-3 bg-page text-surface-page font-mono text-ds-caption px-2 py-0.5">Top pick</span>
                            </div>
                            <div className="p-5 md:p-6">
                                <div className="font-mono text-ds-caption text-fg-muted">{top.brand}</div>
                                <h2 className="mt-0.5 text-ds-title font-bold text-fg">
                                    <Link href={`/consoles/${top.slug}`} className="hover:text-page transition-colors">{top.name}</Link>
                                </h2>
                                <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                    {top.score !== null && <span className="font-pixel text-ds-title text-page">{top.score}</span>}
                                    {top.score !== null && <span className="font-mono text-ds-caption text-fg-secondary">Circuit Score</span>}
                                    <Grade system={system} grade={top.grade} />
                                </div>
                                {topLines.length > 0 && (
                                    <ul className="mt-4 grid gap-1.5">
                                        {topLines.map((t) => (
                                            <li key={t} className="flex gap-2.5 text-ds-body text-fg-secondary">
                                                <span aria-hidden className="font-mono text-status-success">+</span>{t}
                                            </li>
                                        ))}
                                        {top.pros.length > 0 && top.cons[0] && (
                                            <li className="flex gap-2.5 text-ds-body text-fg-secondary">
                                                <span aria-hidden className="font-mono text-status-error">−</span>{top.cons[0]}
                                            </li>
                                        )}
                                    </ul>
                                )}
                                <div className="mt-5 flex flex-wrap items-center gap-3">
                                    {top.price !== null && <span className="text-ds-heading font-semibold text-fg mr-1">{money(top.price)}</span>}
                                    <ShopButtons shops={top.shops} placement="best_of" product={top.name} price={top.price} tone="violet" label="long" className="w-full sm:w-auto" />
                                    <Link href={`/consoles/${top.slug}`} className={buttonClass('outline')}>Full specs</Link>
                                </div>
                            </div>
                        </section>

                        {/* The rest */}
                        {rest.length > 0 && (
                            <section aria-labelledby="ranking" className="mt-14">
                                <h2 id="ranking" className="font-pixel text-ds-title text-fg mb-6">The full ranking</h2>
                                <ol className="pl-px pt-px" start={2}>
                                    {rest.map((it, i) => (
                                        <li key={it.id}
                                            className="-ml-px -mt-px grid grid-cols-[36px_64px_minmax(0,1fr)] md:grid-cols-[48px_72px_minmax(0,1.3fr)_minmax(0,1fr)_170px] gap-x-3 gap-y-2 items-center bg-surface-card border border-line px-4 py-3.5 hover:bg-surface-raised transition-colors">
                                            <span className="font-pixel text-ds-body text-fg-muted">{i + 2}</span>
                                            <Thumb src={it.image} alt="" />
                                            <div className="min-w-0">
                                                <Link href={`/consoles/${it.slug}`} className="block font-semibold text-fg truncate hover:text-page transition-colors">{it.name}</Link>
                                                <div className="flex flex-wrap items-center gap-x-2">
                                                    <span className="font-mono text-ds-caption text-fg-muted">{it.brand}</span>
                                                    <Grade system={system} grade={it.grade} />
                                                </div>
                                            </div>
                                            <div className="col-start-2 col-span-2 md:col-auto flex items-center gap-2.5">
                                                {it.score !== null ? (
                                                    <>
                                                        <span className="flex-1 h-2 bg-surface-raised border border-line" aria-hidden>
                                                            <span className="block h-full bg-page" style={{ width: `${it.score}%` }} />
                                                        </span>
                                                        <span className="w-8 text-right font-mono text-ds-label text-page tabular-nums" aria-label={`Circuit Score ${it.score}`}>{it.score}</span>
                                                    </>
                                                ) : (
                                                    <span className="font-mono text-ds-caption text-fg-muted">Not scored yet</span>
                                                )}
                                            </div>
                                            <div className="col-start-2 col-span-2 md:col-auto flex items-center justify-between md:justify-end gap-3">
                                                <span className="font-semibold text-fg tabular-nums">{it.price !== null ? money(it.price) : ''}</span>
                                                <ShopLinks item={it} />
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        )}
                    </>
                )}

                <section id="how" aria-labelledby="how-title" className="mt-14 scroll-mt-24">
                    <h2 id="how-title" className="font-pixel text-ds-title text-fg mb-6">How we rank</h2>
                    <div className="grid md:grid-cols-3 pl-px pt-px">
                        {how.map((h, i) => (
                            <div key={h.title} className="-ml-px -mt-px bg-surface-card border border-line p-5">
                                <div className="font-mono text-ds-label text-page mb-2">{i + 1}. {h.title}</div>
                                <p className="text-ds-body text-fg-secondary">{h.text}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {page === 'best' && <ReadingTracker />}

                {faqs.length > 0 && (
                    <section aria-labelledby="faq-title" className="mt-14">
                        <h2 id="faq-title" className="font-pixel text-ds-title text-fg mb-6">Questions</h2>
                        <div>
                            {faqs.map((f) => (
                                <details key={f.q} className="-mt-px border border-line bg-surface-card group">
                                    <summary className="cursor-pointer list-none px-5 py-4 font-semibold text-fg flex justify-between gap-4">
                                        {f.q}<span aria-hidden className="font-mono text-fg-muted group-open:rotate-45 motion-safe:transition-transform">+</span>
                                    </summary>
                                    <p className="px-5 pb-4 text-ds-body text-fg-secondary">{f.a}</p>
                                </details>
                            ))}
                        </div>
                    </section>
                )}

                {extra}

                <div className="mt-14 border border-line bg-surface-card p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-ds-body text-fg-secondary">Not sure which fits you? Answer eight quick questions.</p>
                    <Link href="/finder" className={buttonClass('outline')}>Run the Finder</Link>
                </div>
                <p className="mt-6 font-mono text-ds-caption text-fg-muted">As an Amazon Associate we earn from qualifying purchases. AliExpress links may also earn us a commission.</p>
            </div>
        </div>
    );
}
