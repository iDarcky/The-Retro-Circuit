import Link from '../ui/HoverPrefetchLink';
import type { ReactNode } from 'react';
import { PixelMark } from '../console-v2/PixelIcon';
import FinderBox from '../look/FinderBox';
import { Band, Look, Section, type Crumb } from '../look/Look';
import Questions from '../look/Questions';
import Tile from '../look/Tile';
import { bandLink, button, COLUMN, h2, h3, whole } from '../look/styles';
import ShopButtons from '../shop/ShopButtons';
import type { RankItem } from '../../lib/bestof/rank';
import { money } from '../../lib/utils/money';

/* A ranked buying page: the top pick's photo in the coloured band, the top pick itself, a
 * scoreboard of the rest, how we rank, questions, the Finder. Used by /best/* and the chip, OS
 * and chip-maker pages, so all of them read as one kind of page. */

export type { Crumb };
export interface Faq { q: string; a: string }

const GRADE_TONE: Record<string, string> = {
    Perfect: 'text-status-success',
    Great: 'text-status-success',
    Playable: 'text-status-warning',
    Struggles: 'text-status-warning',
    Unplayable: 'text-status-error',
};

const fullName = (it: RankItem) => (it.brand && !it.name.toLowerCase().startsWith(it.brand.toLowerCase()) ? `${it.brand} ${it.name}` : it.name);

function Grade({ system, grade }: { system?: string | null; grade: string | null }) {
    if (!system || !grade) return null;
    return <>{system} <span className={`font-bold ${GRADE_TONE[grade] ?? ''}`}>{grade.toLowerCase()}</span></>;
}

/* Each row names its shops as small links, so you can see where it is sold. */
function ShopLinks({ item, className = '' }: { item: RankItem; className?: string }) {
    if (item.shops.length === 0) return null;
    return (
        <span className={`flex flex-wrap gap-x-5 text-[17px] ${className}`}>
            {item.shops.map((s) => (
                <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    data-placement="best_of"
                    data-product={item.name}
                    data-price={item.price ?? undefined}
                    className="inline-flex items-center min-h-[44px] whitespace-nowrap font-semibold text-link hover:text-fg hover:underline underline-offset-4"
                >
                    {s.confidence === 'direct' ? s.vendor : `Search ${s.vendor}`}
                </a>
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
    /** Anything page-specific under the questions, e.g. sibling links. */
    extra?: ReactNode;
    /** Page colour: yellow for best-of, cyan for the console facet pages. */
    page?: 'best' | 'vault';
}) {
    const [top, ...rest] = items;
    const topLines = top ? (top.pros.length ? top.pros.slice(0, 3) : top.facts) : [];
    const cell = 'py-2.5 pl-6 border-b border-line text-left align-middle';

    return (
        <Look page={page} tone={page === 'best' ? 'yellow' : 'cyan'}>
            <Band
                crumbs={crumbs}
                title={`${lead} ${accent}`}
                lead={intro}
                artCentered
                art={top?.image ? (
                    <a href="#top-pick" className="block pb-6 lg:pb-9 text-center text-band-ink group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={top.image} alt={fullName(top)} decoding="async" fetchPriority="high" className="block mx-auto w-[240px] h-[180px] lg:w-[340px] lg:h-[260px] object-contain [image-rendering:pixelated]" />
                        <span className="block mt-3 text-[17px] leading-[1.35]">Top pick: <span className="font-bold group-hover:underline underline-offset-4">{whole(top.name)}</span></span>
                    </a>
                ) : undefined}
            >
                <p className="mt-4 lg:mt-5 flex flex-wrap items-center gap-x-6 text-[17px] text-band-soft">
                    <span>{items.length} handheld{items.length === 1 ? '' : 's'}</span>
                    {meta?.map((m) => <span key={m}>{m}</span>)}
                    <a href="#how" className={`${bandLink} inline-flex items-center min-h-[44px] font-bold`}>How we rank</a>
                </p>
            </Band>

            {!top ? (
                <p className={`${COLUMN} pt-10 lg:pt-14 text-[20px]`}>
                    {emptyText ?? 'No handhelds match yet. This page fills in as the catalogue grows.'}
                </p>
            ) : (
                <>
                    <section id="top-pick" aria-labelledby="top-pick-name" className={`${COLUMN} pt-9 pb-5 lg:pt-12 lg:pb-8 scroll-mt-4`}>
                        <div className="grid gap-7 lg:gap-16 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
                            <div>
                                <p className="text-fg-secondary">Top pick</p>
                                <h2 id="top-pick-name" className={h2}>
                                    <Link href={`/consoles/${top.slug}`} className="hover:underline underline-offset-4 decoration-2">{whole(fullName(top))}</Link>
                                </h2>
                                {(top.score !== null || (system && top.grade)) && (
                                    <p className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
                                        {top.score !== null && (
                                            <span className="flex items-center gap-3">
                                                <span className="text-[44px] leading-none font-extrabold tracking-[-0.02em]">{top.score}</span>
                                                <span className="text-[17px] leading-[1.3] text-fg-secondary">out of 100<br />Circuit Score</span>
                                            </span>
                                        )}
                                        <span className="text-[19px]"><Grade system={system} grade={top.grade} /></span>
                                    </p>
                                )}
                                {topLines.length > 0 && (
                                    <ul className="mt-5 flex flex-col gap-[11px] text-[19px] leading-[1.4]">
                                        {topLines.map((t) => (
                                            <li key={t} className="flex gap-3"><PixelMark name="plus" className="mt-[3px] w-5 h-5 text-status-success" /><span>{t}</span></li>
                                        ))}
                                        {top.pros.length > 0 && top.cons[0] && (
                                            <li className="flex gap-3"><PixelMark name="minus" className="mt-[3px] w-5 h-5 text-status-warning" /><span>{top.cons[0]}</span></li>
                                        )}
                                    </ul>
                                )}
                            </div>
                            <div>
                                {top.price !== null && (
                                    <p className="mb-5 flex items-center gap-5">
                                        <span className="text-[52px] lg:text-[60px] leading-none font-extrabold tracking-[-0.03em]">{money(top.price)}</span>
                                        <span className="text-fg-secondary">Launch price</span>
                                    </p>
                                )}
                                <div className="flex flex-col gap-3">
                                    <ShopButtons shops={top.shops} placement="best_of" product={top.name} price={top.price} tone="buy" size="lg" className="!gap-3" />
                                    <Link href={`/consoles/${top.slug}`} className={button.line}>Full specs</Link>
                                </div>
                            </div>
                        </div>
                    </section>

                    {rest.length > 0 && (
                        <Section id="ranking" title="The full ranking">
                            {/* Phones: a list. */}
                            <ol start={2} className="lg:hidden border-b border-line">
                                {rest.map((it, i) => (
                                    <li key={it.id} className="flex gap-3.5 border-t border-line py-3.5 leading-[1.35]">
                                        <span className="shrink-0 flex flex-col items-start gap-1">
                                            <span className="text-[17px] text-fg-secondary">{i + 2}</span>
                                            <Tile src={it.image} kind={it.kind} sizes="88px" pad="p-1.5" className="w-[88px] h-[66px]" />
                                        </span>
                                        <span className="flex-1 min-w-0">
                                            <Link href={`/consoles/${it.slug}`} className="flex items-baseline justify-between gap-3 text-fg">
                                                <span className="min-w-0 text-[19px] font-bold">{whole(it.name)}</span>
                                                {it.price !== null && <span className="shrink-0 text-[19px] font-bold">{money(it.price)}</span>}
                                            </Link>
                                            <span className="block text-[17px] text-fg-secondary">{it.brand}{it.score !== null && <>, score <span className="font-bold text-fg">{it.score}</span></>}</span>
                                            {system && it.grade && <span className="block text-[17px] text-fg-secondary"><Grade system={system} grade={it.grade} /></span>}
                                            <ShopLinks item={it} className="-mb-2.5" />
                                        </span>
                                    </li>
                                ))}
                            </ol>

                            {/* Computers: a table. */}
                            <table className="hidden lg:table w-full border-separate border-spacing-0 border border-line border-b-0 text-[19px] leading-[1.35]">
                                <thead>
                                    <tr className="text-[18px] text-fg-secondary">
                                        <th scope="col" className={`${cell} !py-3.5 w-[64px] font-normal`}><span className="sr-only">Place</span></th>
                                        <th scope="col" className={`${cell} !py-3.5 !pl-0 font-normal`}>Handheld</th>
                                        {system && <th scope="col" className={`${cell} !py-3.5 font-normal`}>{system}</th>}
                                        <th scope="col" className={`${cell} !py-3.5 font-normal`}>Score</th>
                                        <th scope="col" className={`${cell} !py-3.5 font-normal`}>Price</th>
                                        <th scope="col" className={`${cell} !py-3.5 font-normal`}>Shops</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rest.map((it, i) => (
                                        <tr key={it.id}>
                                            <td className={`${cell} text-fg-secondary`}>{i + 2}</td>
                                            <th scope="row" className={`${cell} !pl-0 font-bold`}>
                                                <Link href={`/consoles/${it.slug}`} className="flex items-center gap-5 text-fg group">
                                                    <Tile src={it.image} kind={it.kind} sizes="104px" pad="p-1.5" className="shrink-0 w-[104px] h-[65px]" />
                                                    <span><span className="group-hover:underline underline-offset-4">{whole(it.name)}</span><span className="block text-[17px] font-normal text-fg-secondary">{it.brand}</span></span>
                                                </Link>
                                            </th>
                                            {system && <td className={cell}>{it.grade ? <span className={`font-bold ${GRADE_TONE[it.grade] ?? ''}`}>{it.grade}</span> : null}</td>}
                                            <td className={`${cell} font-bold`}>{it.score ?? <span className="font-normal text-fg-secondary">None yet</span>}</td>
                                            <td className={cell}>{it.price !== null ? money(it.price) : ''}</td>
                                            <td className={`${cell} pr-6 !py-0`}><ShopLinks item={it} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </Section>
                    )}
                </>
            )}

            <Section id="how" title="How we rank">
                <ol className="grid lg:grid-cols-3 border-b border-line lg:border">
                    {how.map((h, i) => (
                        <li key={h.title} className={`py-5 border-t border-line lg:border-t-0 lg:p-6 ${i ? 'lg:border-l' : ''}`}>
                            <h3 className={h3}>{h.title}</h3>
                            <p className="mt-1.5 text-fg-secondary">{h.text}</p>
                        </li>
                    ))}
                </ol>
            </Section>

            {faqs.length > 0 && <Section id="questions" title="Questions"><Questions items={faqs} /></Section>}

            {extra}

            <FinderBox className="pt-6 lg:pt-8" />
            <p className={`${COLUMN} pt-6 pb-14 lg:pb-20 text-[16px] text-fg-secondary`}>As an Amazon Associate we earn from qualifying purchases. AliExpress links may also earn us a commission.</p>
        </Look>
    );
}
