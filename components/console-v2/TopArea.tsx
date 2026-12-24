'use client';

import { useState, type ReactNode } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { Trophy } from '../awards/Trophy';
import type { AwardBadge } from '../../lib/awards/badges';
import type { Shot } from '../../lib/consoles/page-data';
import Photo from './Photo';
import Mascot, { mascotColumns } from './Mascot';
import { KINDS, type Kind } from './kind';
import { whole } from './Section';

/* The coloured top of a console page: name, photo, what it is, score, awards, mascot.
 *
 * One set of elements for both sizes. On a phone they stack in reading order; from `lg` the
 * grid puts the words on the left and the photo with the mascot on the right. */

export interface OfficialLink { url: string; label: string; kind: 'official' | 'archived' | 'vendor' }

/** Whole sentences up to about four lines, so the short version never stops mid-sentence. */
function leadOf(text: string, max = 205): [string, string] {
    const sentences = text.split(/(?<=[.!?])\s+/);
    let lead = sentences[0], k = 1;
    while (k < sentences.length && lead.length + 1 + sentences[k].length <= max) lead += ` ${sentences[k++]}`;
    return [lead, sentences.slice(k).join(' ')];
}

/** Long names get smaller letters, so they stay on two or three lines. */
const titleSize = (name: string) => (
    name.length <= 18 ? 'text-[44px] lg:text-[62px] xl:text-[76px]'
        : name.length <= 26 ? 'text-[40px] lg:text-[54px] xl:text-[62px]'
            : 'text-[34px] lg:text-[44px] xl:text-[50px]'
);

function About({ text, official, product, className = '' }: { text: string | null; official: OfficialLink | null; product: string; className?: string }) {
    const [open, setOpen] = useState(false);
    const paragraphs = (text ?? '').split(/\n+/).map((p) => p.trim()).filter(Boolean);
    const [lead, rest] = paragraphs.length ? leadOf(paragraphs[0]) : ['', ''];
    const more = !!rest || paragraphs.length > 1;
    if (!lead && !official) return null;
    const link = 'inline-flex items-center min-h-[44px] text-[18px] text-band-ink underline underline-offset-4 decoration-1 hover:decoration-2';
    return (
        <div className={className}>
            {/* The whole text is always in the page (search engines read it); "Read more" only shows it. */}
            {lead && <p className="text-[19px] lg:text-[21px] leading-[1.5]">{lead}{rest && <span className={open ? '' : 'hidden'}> {rest}</span>}</p>}
            {paragraphs.slice(1).map((p, i) => <p key={i} className={`mt-3.5 lg:mt-4 text-[19px] lg:text-[21px] leading-[1.5] ${open ? '' : 'hidden'}`}>{p}</p>)}
            {(more || official) && (
                <div className="flex flex-wrap items-center gap-x-7">
                    {more && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${link} font-bold`}>{open ? 'Read less' : 'Read more'}</button>}
                    {official && (
                        <a
                            href={official.url}
                            target="_blank"
                            rel={`noopener noreferrer ${official.kind === 'vendor' ? 'sponsored' : 'nofollow'}`}
                            // Counted apart from buy clicks: Insights has its own panel for these.
                            data-shop="no"
                            data-product={product}
                            data-placement={official.kind === 'archived' ? 'console_archived' : 'console_official'}
                            className={`${link} font-bold`}
                        >
                            {official.label}<span aria-hidden="true">&nbsp;&#8599;</span>
                        </a>
                    )}
                </div>
            )}
        </div>
    );
}

export default function TopArea({ title, brand, brandSlug, share, shots, about, official, product, score, price, awards, kind }: {
    title: string;
    brand: string | null;
    brandSlug: string | null;
    share: ReactNode;
    shots: Shot[];
    about: string | null;
    official: OfficialLink | null;
    product: string;
    score: number | null;
    price: string | null;
    awards: AwardBadge[];
    kind: Kind | null;
}) {
    const crumb = 'inline-block py-[9px] text-band-soft underline underline-offset-4 decoration-1 hover:text-band-ink hover:decoration-2';
    const figure = 'block text-[40px] lg:text-[52px] leading-none font-extrabold tracking-[-0.02em] tabular-nums';
    const cells = (score !== null ? 1 : 0) + (price ? 1 : 0);
    return (
        <section aria-label={title} className="cp-band bg-band text-band-ink">
            <div className="max-w-[1120px] mx-auto px-5 lg:px-10 pt-2.5 lg:pt-5">
                <div className="flex items-center justify-between gap-4 text-[17px]">
                    <nav aria-label="Breadcrumb" className="min-w-0">
                        <Link href="/consoles" className={crumb}>Consoles</Link>
                        {brand && (
                            <>
                                <span aria-hidden="true" className="px-1.5 text-band-soft">/</span>
                                {brandSlug ? <Link href={`/fabricators/${brandSlug}`} className={crumb}>{brand}</Link> : <span className="text-band-soft">{brand}</span>}
                            </>
                        )}
                    </nav>
                    {share}
                </div>

                <div className="mt-1.5 lg:mt-4 flex flex-col lg:grid lg:grid-cols-[auto_minmax(0,1fr)_41%] lg:grid-rows-[auto_auto_1fr_auto]">
                    <h1 className={`font-extrabold leading-[1.02] tracking-[-0.03em] text-balance break-words lg:col-span-2 lg:row-start-1 lg:pr-14 ${titleSize(title)}`}>{whole(title)}</h1>

                    <Photo shots={shots} name={title} className="my-5 lg:my-0 lg:col-start-3 lg:row-start-1 lg:row-span-3" />

                    {cells > 0 && (
                        <div className={`grid ${cells > 1 ? 'grid-cols-2' : 'grid-cols-1'} mb-4 border-y border-band-line lg:block lg:mb-0 lg:mt-5 lg:border-0 lg:col-start-1 lg:row-start-3 lg:row-span-2 lg:pb-11 ${score === null ? 'lg:hidden' : ''}`}>
                            {score !== null && (
                                <a href="#score" className="block py-3 lg:py-0 lg:flex lg:items-center lg:gap-3 text-band-ink">
                                    <span className={figure}>{score}</span>
                                    <span className="mt-1.5 lg:mt-0 block text-[17px] leading-[1.3] text-band-soft lg:text-band-ink whitespace-nowrap">out of 100<span className="lg:hidden">, our score</span><span className="hidden lg:block">Circuit Score</span></span>
                                </a>
                            )}
                            {price && (
                                <a href="#buy" className={`block py-3 lg:hidden text-band-ink ${score !== null ? 'pl-4 border-l border-band-line' : ''}`}>
                                    <span className={figure}>{price}</span>
                                    <span className="mt-1.5 block text-[17px] leading-[1.3] text-band-soft">launch price</span>
                                </a>
                            )}
                        </div>
                    )}

                    <About text={about} official={official} product={product} className="lg:col-span-2 lg:row-start-2 lg:mt-5 lg:pr-14" />

                    {awards.length > 0 && (
                        <ul className={`mt-3 lg:mt-5 lg:pb-11 lg:row-start-3 lg:row-span-2 lg:pr-14 ${score === null ? 'lg:col-start-1 lg:col-span-2' : 'lg:col-start-2 lg:pl-[22px]'}`}>
                            {awards.map((a) => (
                                <li key={a.href} className={`border-t border-band-line lg:border-t-0 ${score === null ? '' : 'lg:border-l lg:pl-[22px]'}`}>
                                    <Link href={a.href} className="flex items-center gap-3.5 lg:gap-3 pt-3 pb-1 lg:py-0.5 text-band-ink text-[18px] lg:text-[17px] leading-[1.3] hover:underline underline-offset-4">
                                        <Trophy finish="gold" className="w-10 h-auto shrink-0" />
                                        <span>{a.subtitle ?? `${a.award} winner`}<br />{a.edition.replace(' Awards ', ' ')}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}

                    {kind && (
                        <div className="mt-3.5 pt-4 border-t border-band-line flex items-end justify-between gap-[72px] lg:col-start-3 lg:row-start-4 lg:mt-6 lg:pt-0 lg:border-0 lg:justify-end lg:gap-[92px]">
                            <div className="pb-4 lg:pb-5 text-[17px] leading-[1.35] text-band-soft">
                                <div className="text-[18px] font-bold text-band-ink">{KINDS[kind].label}</div>
                                {KINDS[kind].line}
                            </div>
                            <div className="shrink-0 w-[calc(var(--cols)*4px)] lg:w-[calc(var(--cols)*5px)]" style={{ ['--cols' as string]: mascotColumns(kind) }}>
                                <Mascot kind={kind} />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
