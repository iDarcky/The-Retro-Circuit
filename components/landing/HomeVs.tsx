'use client';

import { useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import '../arena-v2/vs.css';
import { button, whole, WIDE } from '../look/styles';
import { money } from '../../lib/utils/money';
import type { HomeItem, HomePair } from './home-types';
import Pic from './Pic';

const FACTS: { label: string; get: (d: HomeItem) => number | null; show: (n: number) => string; less?: boolean }[] = [
    { label: 'Price', get: (d) => d.price, show: money, less: true },
    { label: 'Screen', get: (d) => d.screenIn, show: (n) => `${n}"` },
    { label: 'Battery', get: (d) => d.batteryMah, show: (n) => `${n.toLocaleString('en-US')} mAh` },
    { label: 'Weight', get: (d) => d.weightG, show: (n) => `${Math.round(n)} g`, less: true },
];

/** VS Mode, full width: two handhelds, the numbers that differ with the better one marked, and a few
 *  other matchups to flip to. A number one of them lacks is left out. */
export default function HomeVs({ pairs }: { pairs: HomePair[] }) {
    const [at, setAt] = useState(0);
    const { a, b, href } = pairs[at];
    const facts = FACTS.flatMap((f) => {
        const x = f.get(a), y = f.get(b);
        return x && y ? [{ ...f, x, y, best: x === y ? null : (x < y) === !!f.less ? 'a' : 'b' }] : [];
    });
    return (
        <section aria-labelledby="home-vs">
            <div className={`${WIDE} pt-10 lg:pt-14 pb-6 lg:pb-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-5`}>
                <h2 id="home-vs" className="home-title">Put two side by side</h2>
                <Link href="/arena" className={button.line}>Pick your own two</Link>
            </div>
            <div className="cp-band vs-wide hv">
                <span data-side="a" className="absolute inset-y-0 left-0 w-1/2"><span className="vs-half vs-half-a" /></span>
                <span data-side="b" className="absolute inset-y-0 right-0 w-1/2"><span className="vs-half vs-half-b" /></span>
                <div className={`${WIDE} hv-grid`} key={href}>
                    {([['a', a], ['b', b]] as const).map(([side, d]) => (
                        <Link key={side} href={`/consoles/${d.slug}`} data-side={side} className={`hv-side hv-${side}`}>
                            <span className="hv-photo"><Pic item={d} /></span>
                            <span className="hv-name">{whole(d.name)}</span>
                        </Link>
                    ))}
                    <span aria-hidden="true" className="hv-badge font-pixel">VS</span>
                    <table className="hv-facts">
                        <caption className="sr-only">{a.name} and {b.name}, the better number marked</caption>
                        <thead className="sr-only"><tr><th scope="col">{a.name}</th><th scope="col">Spec</th><th scope="col">{b.name}</th></tr></thead>
                        <tbody>
                            {facts.map((f) => (
                                <tr key={f.label}>
                                    <td data-best={f.best === 'a' || undefined}><span>{f.show(f.x)}{f.best === 'a' && <span className="sr-only">, better</span>}</span></td>
                                    <th scope="row">{f.label}</th>
                                    <td data-best={f.best === 'b' || undefined}><span>{f.show(f.y)}{f.best === 'b' && <span className="sr-only">, better</span>}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <Link href={href} className={`${button.main} hv-go`}>See every spec</Link>
                </div>
            </div>
            <div role="group" aria-label="Other matchups" className="hv-more">
                {pairs.map((p, i) => (
                    <button key={p.href} type="button" aria-pressed={i === at} onClick={() => setAt(i)}><span>{whole(p.a.label)}</span> <span className="hv-v">vs</span> <span>{whole(p.b.label)}</span></button>
                ))}
            </div>
        </section>
    );
}
