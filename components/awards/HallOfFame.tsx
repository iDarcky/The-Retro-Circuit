'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { HallOfFameEntry } from '../../lib/awards/editions';
import type { HandheldFacts } from '../../lib/awards/facts';
import { WhySheet } from './AwardSheet';
import { Trophy } from './Trophy';

/**
 * The hall of fame cards. A card opens a details sheet (facts, the owner's words, a link to the
 * full specs) instead of leaving the page (owner, 18 Dec). The next year's card waits, greyed out.
 */
export function HallOfFame({ entries, nextYear, facts, preview = false }: { entries: HallOfFameEntry[]; nextYear: number; facts: Record<string, HandheldFacts>; preview?: boolean }) {
    const [open, setOpen] = useState<HallOfFameEntry | null>(null);

    return (
        <>
            <div className="md:col-span-12 mt-8 grid grid-cols-1 sm:grid-cols-3 pl-px pt-px">
                {entries.map((h) => {
                    const image = h.image ?? (h.slug ? facts[h.slug]?.image : undefined);
                    return (
                        <button
                            key={h.year}
                            type="button"
                            onClick={() => setOpen(h)}
                            className="group -ml-px -mt-px flex flex-col text-left bg-surface-card border border-line hover:bg-surface-raised p-5 md:p-7 min-h-[200px]"
                        >
                            <span className="flex items-center justify-between w-full">
                                <span className="font-pixel text-[16px] text-page">{h.year}</span>
                                <span className="flex items-center gap-1 font-mono text-ds-caption text-fg-muted group-hover:text-fg">
                                    Details <ChevronRight aria-hidden className="w-3.5 h-3.5" />
                                </span>
                            </span>
                            <span className="flex items-end justify-between gap-4 w-full mt-5">
                                <span>
                                    <Trophy finish="gold" className="w-10 h-auto" />
                                    <span className="block mt-4 text-ds-body text-fg-secondary">{h.brand}</span>
                                    <span className="block text-ds-heading font-bold">{h.name}</span>
                                </span>
                                {image && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={image} alt="" loading="lazy" className="w-24 md:w-28 aspect-[4/3] object-contain shrink-0" />
                                )}
                            </span>
                            {h.note && <span className="block mt-3 font-mono text-ds-caption text-fg-muted">{h.note}</span>}
                        </button>
                    );
                })}
                <div className="-ml-px -mt-px bg-surface-card border border-line p-5 md:p-7 min-h-[200px]">
                    <span className="font-pixel text-[16px] text-line-strong">{nextYear}</span>
                    <span className="block mt-5 text-ds-body text-fg-muted">To be decided</span>
                </div>
            </div>
            {open && (
                <WhySheet
                    award={{
                        id: `hall-${open.year}`,
                        name: `Hall of fame ${open.year}`,
                        winners: [{ name: open.name ?? '', brand: open.brand, slug: open.slug, note: open.note, image: open.image }],
                        nominees: [],
                        why: open.why,
                    }}
                    facts={facts}
                    label="In the hall of fame"
                    badge="Hall of fame"
                    preview={preview}
                    placeholder="Your words go here: why this handheld belongs in the hall of fame."
                    onClose={() => setOpen(null)}
                />
            )}
        </>
    );
}
