'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

/** A brand's logo, straight on the colour behind it: a white box around it blends away. Brands
 *  without a logo, or with a file that will not load, get their name instead (`plain`: nothing,
 *  for places that already say the name). */
export default function BrandLogo({ logo, name, sizes, priority = false, plain = false }: { logo: string | null; name: string; sizes: string; priority?: boolean; plain?: boolean }) {
    const [broken, setBroken] = useState(false);
    const img = useRef<HTMLImageElement>(null);
    // A file that failed before React took over never fires onError.
    useEffect(() => { if (img.current?.complete && img.current.naturalWidth === 0) setBroken(true); }, []);

    if (logo && !broken) {
        return (
            <span className="relative block w-full h-full">
                <Image ref={img} src={logo} alt={`${name} logo`} fill sizes={sizes} priority={priority} onError={() => setBroken(true)} className="object-contain mix-blend-multiply" />
            </span>
        );
    }
    return plain ? null : <span className="text-[22px] leading-[1.15] font-extrabold tracking-[-0.01em] text-center text-band-ink">{name}</span>;
}
