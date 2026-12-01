import Link from '../ui/HoverPrefetchLink';
import Image from 'next/image';

/* A brand on the Fabricators index, on the design system: neutral card, the logo on a
 * white chip (most logos are dark and vanish on black), then name, handheld count and a
 * one-line tagline. The brand's own colour appears only as a small square key by the
 * name, the same way shape colours work in the Vault. */

export interface BrandCardProps {
    href: string;
    name: string;
    tagline: string | null;
    count: number;
    color: string;
    logo: string | null;
}

export default function BrandCard({ href, name, tagline, count, color, logo }: BrandCardProps) {
    return (
        <Link
            href={href}
            className="group flex flex-col border border-line bg-surface-card transition duration-150 ease-out hover:border-fg-muted hover:-translate-y-0.5 motion-reduce:transform-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
        >
            <span className="h-24 flex items-center justify-center bg-surface-raised px-5">
                <span className="relative w-full max-w-[180px] h-12 bg-white px-3 py-2">
                    {logo ? (
                        <span className="relative block w-full h-full"><Image src={logo} alt={`${name} logo`} fill sizes="180px" className="object-contain" /></span>
                    ) : (
                        <span className="absolute inset-0 flex items-center justify-center font-pixel text-[9px] text-black uppercase text-center leading-tight px-2">{name}</span>
                    )}
                </span>
            </span>
            <span className="flex flex-col gap-1 px-3 py-2.5 border-t border-line">
                <span className="flex items-center gap-2 min-w-0">
                    <span aria-hidden className="w-2 h-2 shrink-0" style={{ background: color }} />
                    <span className="text-ds-label font-semibold text-fg truncate">{name}</span>
                    <span className="ml-auto shrink-0 font-mono text-ds-caption text-fg-muted tabular-nums">{count}</span>
                </span>
                <span className="text-ds-caption text-fg-muted leading-snug line-clamp-1 min-h-[1lh]">{tagline ?? ' '}</span>
            </span>
        </Link>
    );
}
