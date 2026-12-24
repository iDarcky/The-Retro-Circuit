'use client';

import Link from '../ui/HoverPrefetchLink';
import { logEvent } from '../../lib/analytics/events';
import { QUESTIONS } from '../../lib/finder/questions';
import { ANSWER_COLORS } from '../finder-v2/answer-colors';

const FIRST = QUESTIONS[0];

/** The Finder's first question. An answer opens the Finder on question two, the same way its own
 *  first screen does (`answer` in FinderV2). */
export default function FinderStart() {
    return (
        <ul className="grid gap-2">
            {FIRST.options.map((o, i) => (
                <li key={o.id}>
                    <Link
                        href={`/finder?profile=${o.id}${o.id === 'gift' ? '&tone_mode=gift' : ''}&step=q2`}
                        onClick={() => logEvent('finder_answer', { step: 1, question: FIRST.id, answer: o.id })}
                        className="group flex items-stretch min-h-[68px] bg-surface-raised hover:bg-line transition-colors"
                    >
                        <span aria-hidden="true" className={`shrink-0 w-14 lg:w-[68px] flex items-center justify-center font-pixel text-[18px] lg:text-[20px] leading-none text-black ${ANSWER_COLORS[i].bg}`}>{'ABCDEF'[i]}</span>
                        <span className="self-center px-4 lg:px-5 py-2.5 leading-[1.3]">
                            <span className="block text-[19px] lg:text-[21px] font-bold">{o.label}</span>
                            <span className="block text-[17px] text-fg-secondary">{o.description}</span>
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
