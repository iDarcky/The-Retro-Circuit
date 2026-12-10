import Link from '../ui/HoverPrefetchLink';
import Image from 'next/image';

/* One handheld in a listing, on the design system: a plain shelf card (raised image tile,
 * brand, name, price). Interim: the console card gets its own design round later. */

export interface CardDevice {
    slug: string;
    name: string;
    brand?: string | null;
    image?: string | null;
    shape?: string | null;
    price?: number | null;
    chip?: string | null;
    screen?: number | null;
    os?: string | null;
    year?: string | null;
}

/** Shape colour key, the same signal colours as the face buttons. */
export const SHAPE_COLOR: Record<string, string> = {
    horizontal: 'bg-[#8b5cf6]',
    vertical: 'bg-[#22d3ee]',
    clamshell: 'bg-[#ef4444]',
};

const OS_LABEL: Record<string, string> = { android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS', proprietary: 'Own OS' };

export function osLabel(os?: string | null) {
    if (!os) return null;
    return OS_LABEL[os.toLowerCase()] ?? os.charAt(0).toUpperCase() + os.slice(1);
}

export default function DeviceCard({ d, priority = false }: { d: CardDevice; priority?: boolean }) {
    return (
        <Link
            href={`/consoles/${d.slug}`}
            className="group flex flex-col border border-line bg-surface-card transition duration-150 ease-out hover:border-fg-muted hover:-translate-y-0.5 motion-reduce:transform-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
        >
            <span className="relative aspect-[4/3] flex items-center justify-center p-4 bg-surface-raised">
                {d.image ? (
                    <span className="relative w-full h-full">
                        <Image src={d.image} alt={d.name} fill sizes="(min-width: 1536px) 15vw, (min-width: 1024px) 18vw, (min-width: 640px) 30vw, 45vw" className="object-contain" priority={priority} />
                    </span>
                ) : (
                    <span className="font-mono text-ds-caption text-fg-muted">No photo yet</span>
                )}
            </span>
            <span className="flex flex-col gap-1 px-3 py-2.5 border-t border-line">
                <span className="flex items-center justify-between gap-2 font-mono text-ds-caption text-fg-muted">
                    <span className="truncate">{d.brand}</span>
                    {d.year && <span>{d.year}</span>}
                </span>
                <span className="flex items-baseline justify-between gap-3">
                    <span className="text-ds-label font-semibold text-fg leading-tight truncate">{d.name}</span>
                    {d.price ? <span title="Launch price" className="shrink-0 font-mono text-ds-label text-fg-secondary tabular-nums"><span className="sr-only">Launch price </span>${d.price}</span> : null}
                </span>
            </span>
        </Link>
    );
}
