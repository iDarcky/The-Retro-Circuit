'use client';

import { useState } from 'react';
import Link from 'next/link';
import Mascot, { mascotColumns } from '../../console-v2/Mascot';
import { KINDS, type Kind } from '../../console-v2/kind';
import { button, WIDE } from '../../look/styles';
import type { Ideas } from './data';
import Pic from './Pic';

const ORDER: Kind[] = ['emulation', 'legacy', 'pc_gaming', 'fpga'];
const BIG: Record<Kind, string> = { emulation: 'Emulation', legacy: 'Original', pc_gaming: 'PC', fpga: 'FPGA' };

/** Idea C: a character select. Four mascots, one per kind of handheld. */
export default function KindsHero({ kinds, count, total }: Pick<Ideas, 'kinds' | 'count' | 'total'>) {
    const [at, setAt] = useState<Kind>('emulation');
    return (
        <header className="ih-c">
            <div className={`${WIDE} pt-7 lg:pt-11 pb-6 lg:pb-9 flex flex-col lg:flex-row lg:items-end justify-between gap-x-12 gap-y-5`}>
                <div>
                    <h1 className="font-extrabold tracking-[-0.045em] leading-[.95] text-[clamp(44px,13.4vw,64px)] lg:text-[92px]">Pick your player</h1>
                    <p className="mt-3 lg:mt-5 text-[19px] lg:text-[22px] leading-[1.4] text-fg-secondary">{total} handhelds, every spec, in four kinds.</p>
                </div>
                <div className="flex gap-3 shrink-0">
                    <Link href="/finder" className={`${button.main} !px-4 sm:!px-6 grow`}>Help me choose</Link>
                    <Link href="/consoles" className={`${button.line} !px-4 sm:!px-6`}>See all</Link>
                </div>
            </div>
            <div className="ih-cols">
                {ORDER.map((k) => {
                    const on = k === at, n = count[k] ?? 0;
                    return (
                        <div key={k} data-kind={k} data-on={on} className="cp-band ih-col bg-band text-band-ink">
                            <button type="button" aria-expanded={on} onClick={() => setAt(k)} className="ih-pick">
                                <span className="ih-label"><b>{BIG[k]}</b><span className="ih-line">{KINDS[k].line}</span><span className="ih-n">{n} {n === 1 ? 'handheld' : 'handhelds'}</span></span>
                                <span className="ih-mascot" style={{ width: `calc(${mascotColumns(k)} * var(--px))` }}><Mascot kind={k} /></span>
                            </button>
                            <div className="ih-open" inert={!on}>
                                <div className="ih-trio">
                                    {kinds[k].map((d) => <Link key={d.slug} href={`/consoles/${d.slug}`} prefetch={false} className="ih-slot"><span className="ih-stand"><Pic item={d} eager={k === 'emulation'} /></span><span className="ih-name"><b>{d.label}</b></span></Link>)}
                                </div>
                                <Link href="/consoles" className={`${button.band} ih-all`}>{n === 1 ? 'See it' : `See all ${n}`}</Link>
                            </div>
                        </div>
                    );
                })}
            </div>
        </header>
    );
}
