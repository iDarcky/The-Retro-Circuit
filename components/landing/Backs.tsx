'use client';

import { useEffect, useState, type ReactNode } from 'react';
import './backs.css';

const BACKS = [
    { id: 'world', label: 'Pixel worlds' },
    { id: 'light', label: 'Studio light' },
    { id: 'dark', label: 'Dark with glow' },
    { id: 'flat', label: 'Flat color' },
];

/** Preview only: a switch between backgrounds for the homepage. Never merged. */
export default function Backs({ children }: { children: ReactNode }) {
    const [back, setBack] = useState('world');
    useEffect(() => { const h = location.hash.slice(1); if (BACKS.some((b) => b.id === h)) setBack(h); }, []);
    return (
        <div data-back={back}>
            <div role="group" aria-label="Background" className="bk-switch">
                {BACKS.map((b) => <button key={b.id} type="button" aria-pressed={b.id === back} onClick={() => { setBack(b.id); history.replaceState(null, '', `#${b.id}`); }}>{b.label}</button>)}
            </div>
            {children}
        </div>
    );
}
