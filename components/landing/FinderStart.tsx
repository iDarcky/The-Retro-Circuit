'use client';

import Link from '../ui/HoverPrefetchLink';
import Bit from '../brand/Bit';
import { WIDE } from '../look/styles';
import { logEvent } from '../../lib/analytics/events';
import { QUESTIONS } from '../../lib/finder/questions';
import type { HomeData, Scene } from './home-types';
import Pic from './Pic';

const FIRST = QUESTIONS[0];
/** The answers in the order people pick them most (Finder answers, Dec 2026), each in its own world. */
const COLUMNS: { id: string; scene: Scene }[] = [
    { id: 'nostalgia', scene: 'dots' },
    { id: 'performance', scene: 'city' },
    { id: 'onthego', scene: 'meadow' },
    { id: 'completionist', scene: 'clouds' },
    { id: 'gift', scene: 'beach' },
];

/** The Finder's first question, one coloured column per answer. An answer opens the Finder on question
 *  two, the same way its own first screen does (`answer` in FinderV2). */
export default function FinderStart({ photos }: { photos: HomeData['answers'] }) {
    return (
        <section aria-labelledby="home-finder">
            <div className={`${WIDE} pt-10 lg:pt-20 pb-6 lg:pb-12 flex items-end justify-between gap-6`}>
                <div>
                    <h2 id="home-finder" className="home-title">What best describes you?</h2>
                    <p className="mt-3 lg:mt-5 text-[19px] lg:text-[22px] leading-[1.4] text-fg-secondary">Pick one. Seven more questions, and Bit finds three handhelds that fit.</p>
                </div>
                <span className="hidden lg:block shrink-0 -my-6"><Bit size={190} /></span>
            </div>
            <ul className="hf">
                {COLUMNS.map(({ id, scene }) => {
                    const o = FIRST.options.find((x) => x.id === id);
                    if (!o) return null;
                    const photo = photos[id];
                    return (
                        <li key={id} data-scene={scene} className="cp-band text-band-ink">
                            <Link href={`/finder?profile=${o.id}${o.id === 'gift' ? '&tone_mode=gift' : ''}&step=q2`} onClick={() => logEvent('finder_answer', { step: 1, question: FIRST.id, answer: o.id })} className="hf-answer">
                                <span className="hf-words"><b>{o.label}</b><span>{o.description}</span></span>
                                {photo && <span className="hf-photo"><Pic item={photo} /></span>}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
