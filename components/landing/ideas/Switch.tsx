'use client';

import { useEffect, useState, type ReactNode } from 'react';

const IDEAS = [['a', 'Shelf'], ['b', 'Big star'], ['c', 'Pick your player']] as const;

/** The bar that flips between the three ideas (preview only). */
export default function Switch({ a, b, c }: { a: ReactNode; b: ReactNode; c: ReactNode }) {
    const [at, setAt] = useState('a');
    useEffect(() => { const h = window.location.hash.slice(1); if ('abc'.includes(h) && h) setAt(h); }, []);
    return (
        <>
            <div role="group" aria-label="Homepage ideas" className="ih-switch">
                {IDEAS.map(([id, name]) => (
                    <button key={id} type="button" aria-pressed={at === id} onClick={() => { setAt(id); window.history.replaceState(null, '', `#${id}`); }}>{id.toUpperCase()}<span className="ih-sname">{name}</span></button>
                ))}
            </div>
            {at === 'a' ? a : at === 'b' ? b : c}
        </>
    );
}
