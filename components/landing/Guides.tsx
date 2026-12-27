'use client';

import { useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { inlineLink, whole, WIDE } from '../look/styles';
import type { HomeGuide } from './home-types';
import Pic from './Pic';

/** The buying guides as big lines: per visit they send the most people to a shop, so they come before
 *  VS. On a computer one handheld from the guide you point at stands beside them, in that guide's
 *  world; on a phone each line has its own small one. */
export default function Guides({ guides }: { guides: HomeGuide[] }) {
    const [at, setAt] = useState(0);
    const item = guides[at].item ?? guides.find((g) => g.item)?.item;
    return (
        <section aria-labelledby="home-guides" data-tone="yellow">
            <div className={`${WIDE} hg`}>
                <div className="hg-left">
                    <h2 id="home-guides" className="home-title">Buying guides</h2>
                    <p className="mt-2 lg:mt-4 text-[19px] lg:text-[22px]"><Link href="/news" className={`${inlineLink} inline-block py-2`}>All news and guides</Link></p>
                    {item && <span aria-hidden="true" data-scene={guides[at].scene} className="hg-photo"><Pic key={item.slug} item={item} /></span>}
                </div>
                <ul className="hg-list">
                    {guides.map((g, i) => (
                        <li key={g.href}>
                            <Link href={g.href} data-on={i === at || undefined} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)}>
                                <span>{whole(g.title)}</span>
                                {g.item && <span aria-hidden="true" data-scene={g.scene} className="hg-small"><Pic item={g.item} /></span>}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
