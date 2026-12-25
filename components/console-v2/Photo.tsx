'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PhotoMeta } from '../../lib/images/photo-meta';
import type { Shot } from '../../lib/consoles/page-data';

/** Pictures this small are pixel art (or close to it): keep their pixels sharp. */
const isPixelArt = (m: PhotoMeta | null) => !!m && m.width <= 260;

/**
 * One photo, showing only the part with the handheld in it. The empty margins around it are
 * pushed outside the frame (`meta.crop`), and a white studio background is blended into the
 * colour behind it. Without `meta` the whole file is shown.
 */
export function CroppedPhoto({ url, meta, alt, eager = false }: { url: string; meta: PhotoMeta | null; alt: string; eager?: boolean }) {
    const c = meta?.crop;
    return (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
            src={meta?.src ?? url}
            alt={alt}
            fetchPriority={eager ? 'high' : undefined}
            loading={eager ? undefined : 'lazy'}
            decoding="async"
            draggable={false}
            className={`absolute max-w-none ${c ? '' : 'inset-0 w-full h-full object-contain'} ${meta?.backdrop === 'white' ? 'mix-blend-multiply' : ''} ${isPixelArt(meta) ? '[image-rendering:pixelated]' : ''}`}
            style={c ? { width: `${100 / c.w}%`, height: `${100 / c.h}%`, left: `${(-100 * c.x) / c.w}%`, top: `${(-100 * c.y) / c.h}%` } : undefined}
        />
    );
}

/**
 * The photo in the top area: no box, straight on the colour. Arrows and swipe when there is
 * more than one. Its size is known before the file arrives, so nothing below it moves.
 */
export default function Photo({ shots, name, className = '' }: { shots: Shot[]; name: string; className?: string }) {
    const [i, setI] = useState(0);
    const startX = useRef<number | null>(null);
    const n = shots.length;
    if (n === 0) return null;
    const go = (d: number) => setI((k) => (k + d + n) % n);
    const shot = shots[Math.min(i, n - 1)];
    // The frame keeps the first photo's shape, so the page stays put while you flip through.
    const first = shots[0].meta;
    const ratio = first?.ratio ?? 4 / 3;
    const own = shot.meta?.ratio ?? ratio;

    return (
        <div className={className}>
            <div
                className="relative mx-auto select-none [--tall:300px] lg:[--tall:420px] [--pixel:320px] lg:[--pixel:384px]"
                style={{ width: `min(100%, calc(var(--tall) * ${ratio})${isPixelArt(first) ? ', var(--pixel)' : ''})`, aspectRatio: String(ratio) }}
                onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
                onTouchEnd={(e) => {
                    if (startX.current === null || n < 2) return;
                    const dx = e.changedTouches[0].clientX - startX.current;
                    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                    startX.current = null;
                }}
            >
                <div
                    key={shot.id}
                    className="absolute inset-0 m-auto overflow-hidden"
                    style={own >= ratio ? { width: '100%', aspectRatio: String(own) } : { height: '100%', aspectRatio: String(own) }}
                >
                    <CroppedPhoto url={shot.url} meta={shot.meta} alt={shot.alt_text || name} eager />
                </div>
            </div>
            {n > 1 && (
                <div className="mt-4 flex items-center justify-center gap-3 text-band-soft">
                    <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="flex h-11 w-11 items-center justify-center hover:text-band-ink"><ChevronLeft size={24} /></button>
                    <span aria-live="polite" className="text-[17px] tabular-nums">Photo {i + 1} of {n}</span>
                    <button type="button" onClick={() => go(1)} aria-label="Next photo" className="flex h-11 w-11 items-center justify-center hover:text-band-ink"><ChevronRight size={24} /></button>
                </div>
            )}
        </div>
    );
}
