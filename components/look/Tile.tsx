import Image from 'next/image';

/** A handheld's photo on a coloured tile, so a black one still shows on the dark page. The colour
 *  is the one its own page wears (`kind`); without a kind it is the colour of the page it is on. */
export default function Tile({ src, alt = '', kind, sizes, priority = false, className = '', pad = 'p-4', children }: {
    src?: string | null;
    alt?: string;
    kind?: string | null;
    sizes: string;
    priority?: boolean;
    className?: string;
    pad?: string;
    children?: React.ReactNode;
}) {
    return (
        <span data-kind={kind ?? undefined} className={`relative flex items-center justify-center bg-band text-band-ink ${pad} ${className}`}>
            {src
                ? <span className="relative block w-full h-full"><Image src={src} alt={alt} fill sizes={sizes} className="object-contain" priority={priority} /></span>
                : <span className="text-[16px] leading-[1.3] text-band-soft text-center">No photo yet</span>}
            {children}
        </span>
    );
}
