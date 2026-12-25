'use client';

import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Panel } from '../kit/stats';

/** One line of "What's left": ticked, still to do, or not needed. */
export interface Tick { label: string; done: boolean; note?: string }

/** What a console or brand still needs, down the side of its editor. */
export function WhatsLeft({ ticks, children }: { ticks: Tick[]; children?: ReactNode }) {
    const left = ticks.filter(t => !t.done).length;
    return (
        <Panel title="What’s left" action={left ? <span className="tabular-nums">{left} to go</span> : <span className="text-status-success">All done</span>}>
            <ul className="-my-1.5">
                {ticks.map(t => (
                    <li key={t.label} className="flex items-center gap-2.5 py-1.5 text-ds-label font-normal">
                        <span className={`shrink-0 w-4 h-4 grid place-items-center border ${t.done ? 'bg-status-success border-status-success text-surface-page' : 'border-fg-muted'}`} aria-hidden="true">
                            {t.done && <Check size={12} strokeWidth={3} />}
                        </span>
                        <span className={t.done ? 'text-fg-secondary' : 'text-fg'}>{t.label}<span className="sr-only">{t.done ? ', done' : ', still to do'}</span></span>
                        {t.note && <span className="ml-auto text-right text-ds-caption text-fg-muted">{t.note}</span>}
                    </li>
                ))}
            </ul>
            {children}
        </Panel>
    );
}
