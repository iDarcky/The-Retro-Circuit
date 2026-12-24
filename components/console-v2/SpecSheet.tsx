'use client';

import { useId, useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import type { SpecBox } from '../../lib/consoles/spec-sheet';
import type { ColorSquare } from '../../lib/consoles/colors';
import { PixelIcon, PixelMark } from './PixelIcon';
import Section, { inlineLink, whole } from './Section';

/* The specs: always eight boxes.
 *
 * Computer: four in a row, each with its big value and every detail under it. Phone: two in a
 * row with the big value only; tapping a box opens its details across the full width right
 * below the pair. One list for both: on a phone the list items dissolve (`contents`) and the
 * grid orders the boxes and their panels. */

/** The colors a version comes in. The name shows on hover, keyboard focus or a tap. */
function Colors({ squares }: { squares: ColorSquare[] }) {
    const [shown, setShown] = useState<string | null>(null);
    const drawn = squares.filter((s) => s.fill), words = squares.filter((s) => !s.fill);
    return (
        <span className="relative flex flex-wrap items-center justify-end gap-1.5">
            {drawn.map((s) => (
                <button
                    key={s.name}
                    type="button"
                    aria-label={s.name}
                    onPointerEnter={(e) => { if (e.pointerType === 'mouse') setShown(s.name); }}
                    onPointerLeave={(e) => { if (e.pointerType === 'mouse') setShown(null); }}
                    onFocus={() => setShown(s.name)}
                    onBlur={() => setShown(null)}
                    onClick={() => setShown(s.name)}
                    className="relative w-[22px] h-[22px] border border-fg-secondary cursor-default hover:border-fg before:absolute before:-inset-x-[3px] before:-inset-y-2.5 before:content-['']"
                    style={{ background: `linear-gradient(90deg, ${s.fill![0]} 50%, ${s.fill![1]} 50%)` }}
                />
            ))}
            {words.length > 0 && <span className="font-semibold">{words.map((s) => s.name).join(', ')}</span>}
            {shown && <span aria-hidden="true" className="absolute right-0 bottom-full mb-2 px-2.5 py-1 bg-fg text-surface-page text-[16px] leading-[1.3] font-semibold whitespace-nowrap pointer-events-none">{shown}</span>}
        </span>
    );
}

const line = 'flex justify-between gap-4 py-[7px] border-t border-line';

function Details({ box }: { box: SpecBox }) {
    return (
        <>
            {box.rows.map((r) => {
                const many = Array.isArray(r.value);
                return (
                    // The label keeps to one line while there is room, and gives way before a value
                    // breaks inside "680 MHz". Beside a list it gives way first.
                    <div key={r.label} className={many ? `${line} items-baseline` : 'grid grid-cols-[minmax(min-content,max-content)_minmax(min-content,1fr)] gap-x-4 items-baseline py-[7px] border-t border-line'}>
                        <span className="text-fg-secondary">{r.label}</span>
                        <span className={`${many ? 'shrink-0 max-w-[80%]' : ''} font-semibold text-right break-words`}>
                            {Array.isArray(r.value) ? r.value.map((v, i) => <span key={i} className="block">{whole(v)}</span>) : whole(r.value)}
                        </span>
                    </div>
                );
            })}
            {!!box.colors?.length && <div className={`${line} items-center`}><span className="shrink-0 text-fg-secondary">Colors</span><Colors squares={box.colors} /></div>}
            {[...box.flags].sort((a, b) => Number(b.yes) - Number(a.yes)).map((f) => (
                <div key={f.label} className={`${line} items-center`}>
                    <span className="text-fg-secondary">{f.label}</span>
                    <PixelMark name={f.yes ? 'yes' : 'no'} label={f.yes ? 'Yes' : 'No'} className={`w-[18px] h-[18px] ${f.yes ? 'text-status-success' : 'text-fg-secondary'}`} />
                </div>
            ))}
        </>
    );
}

export default function SpecSheet({ boxes }: { boxes: SpecBox[] }) {
    const [open, setOpen] = useState<string | null>(null);
    const [all, setAll] = useState(false);
    const uid = useId();
    const more = (b: SpecBox) => b.rows.length > 0 || b.flags.length > 0 || !!b.colors?.length;

    return (
        <Section id="specs" title="Specs">
            <ul className="grid grid-cols-2 lg:grid-cols-4 pl-px pt-px [container-type:inline-size]">
                {boxes.map((b, i) => {
                    const on = more(b) && (all || open === b.key);
                    const pair = Math.floor(i / 2) * 3;
                    const what = b.key === 'chip' ? 'chip' : 'system';
                    return (
                        <li key={b.key} className="contents lg:block lg:!order-none lg:-ml-px lg:-mt-px lg:border lg:border-line lg:px-5 lg:pt-[22px] lg:pb-4">
                            <div
                                className={`relative min-w-0 -ml-px -mt-px border border-line px-3 pt-3.5 pb-[15px] lg:m-0 lg:border-0 lg:p-0 lg:bg-transparent lg:!order-none ${on ? 'bg-surface-card' : ''}`}
                                style={{ order: pair }}
                            >
                                <h3 className="flex items-center gap-2 lg:gap-3 text-[min(18px,4.6cqw)] lg:text-[18px] leading-[1.25] text-fg-secondary">
                                    <PixelIcon name={b.icon} className="w-5 h-5 lg:w-[26px] lg:h-[26px] text-link" />
                                    <span className="flex-1 min-w-0">{b.name}</span>
                                    {b.tier && <span title={b.tier.meaning} className="hidden lg:inline text-[17px] font-bold text-link">{b.tier.label}</span>}
                                    {more(b) && <span aria-hidden="true" className="lg:hidden text-[22px] leading-[18px] text-link">{on ? '−' : '+'}</span>}
                                </h3>
                                {b.big ? (
                                    <p className={`mt-[11px] lg:mt-3 text-[min(22px,5.64cqw)] ${b.big.length > 19 ? 'lg:text-[min(22px,1.82cqw)]' : 'lg:text-[min(24px,2cqw)]'} leading-[1.2] lg:leading-[1.25] font-extrabold tracking-[-0.02em] text-balance break-words`}>
                                        {b.href ? <Link href={b.href} title={`Every handheld with this ${what}`} className="max-lg:pointer-events-none hover:underline underline-offset-4 decoration-2 decoration-link">{whole(b.big)}</Link> : whole(b.big)}
                                    </p>
                                ) : <p className="mt-[11px] lg:mt-3 text-[17px] leading-[1.5] text-fg-secondary">Not known yet</p>}
                                {b.short && <p className="lg:hidden mt-1 text-[17px] leading-[1.35] text-fg-secondary">{whole(b.short)}</p>}
                                {b.tier && <p className="lg:hidden mt-1 text-[17px] leading-[1.35] font-bold text-link">{b.tier.label}</p>}
                                {more(b) && (
                                    <button
                                        type="button"
                                        aria-expanded={on}
                                        aria-controls={`${uid}-${b.key}`}
                                        aria-label={`${b.name} details`}
                                        onClick={() => { setOpen(on ? null : b.key); setAll(false); }}
                                        className="lg:hidden absolute inset-0"
                                    />
                                )}
                            </div>
                            {more(b) && (
                                <div
                                    id={`${uid}-${b.key}`}
                                    className={`${on ? 'block' : 'hidden'} lg:block col-span-2 -ml-px -mt-px border border-line bg-surface-card px-3.5 pt-3.5 pb-2 leading-[1.4] lg:m-0 lg:mt-[15px] lg:border-0 lg:bg-transparent lg:p-0 lg:text-[17px] lg:leading-[1.35] lg:!order-none`}
                                    style={{ order: pair + 1 + (i % 2) }}
                                >
                                    <p aria-hidden="true" className="lg:hidden mb-2 text-[18px] leading-[1.3] font-bold">{b.name}</p>
                                    <Details box={b} />
                                    {b.href && <p className="lg:hidden border-t border-line"><Link href={b.href} className={`${inlineLink} inline-flex items-center min-h-[44px]`}>Every handheld with this {what}</Link></p>}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
            <button type="button" aria-expanded={all} onClick={() => { setAll(!all); setOpen(null); }} className="lg:hidden w-full min-h-[50px] mt-3 border-2 border-line font-semibold text-fg">
                {all ? 'Hide the details' : 'Show all details'}
            </button>
        </Section>
    );
}
