'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';

const FIVE = [1, 2, 3, 4, 5];
export const starsLabel = (n: number) => `${n} ${n === 1 ? 'star' : 'stars'}`;
const Shape = ({ on, size }: { on: boolean; size: number }) => (
    <Star aria-hidden="true" size={size} strokeWidth={1.75} strokeLinejoin="miter" className={on ? 'fill-[#facc15] text-[#facc15]' : 'text-fg-secondary'} />
);

export function Stars({ n }: { n: number }) {
    return <span role="img" aria-label={starsLabel(n)} className="inline-flex gap-1">{FIVE.map((i) => <Shape key={i} on={i <= n} size={20} />)}</span>;
}

/** Tapping the last lit star again takes the stars off. */
export function PickStars({ label, value, onChange, size = 24 }: { label: string; value: number | null; onChange: (n: number | null) => void; size?: number }) {
    const [over, setOver] = useState(0);
    const lit = over || value || 0;
    return (
        <span role="group" aria-label={label} onPointerLeave={() => setOver(0)} className="inline-flex -ml-2.5">
            {FIVE.map((i) => (
                <button
                    key={i}
                    type="button"
                    aria-pressed={value === i}
                    aria-label={value === i ? `${starsLabel(i)}, tap to clear` : starsLabel(i)}
                    onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOver(i); }}
                    onClick={() => { setOver(0); onChange(value === i ? null : i); }}
                    className="flex items-center justify-center w-[44px] h-[44px]"
                >
                    <Shape on={i <= lit} size={size} />
                </button>
            ))}
        </span>
    );
}
