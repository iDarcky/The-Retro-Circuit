import Link from '../ui/HoverPrefetchLink';
import BrandLogo from './BrandLogo';

/* A brand in a listing: its logo on the page's colour (white boxes behind logos blend away),
 * then name, a one-line tagline and how many handhelds we list. */

export interface BrandCardProps {
    href: string;
    name: string;
    tagline: string | null;
    count: number;
    logo: string | null;
}

export default function BrandCard({ href, name, tagline, count, logo }: BrandCardProps) {
    return (
        <Link href={href} className="group flex flex-col border border-line hover:border-fg-secondary transition-colors text-fg">
            <span className="h-[104px] lg:h-[124px] flex items-center justify-center bg-band px-6 lg:px-9 py-6 lg:py-8">
                <BrandLogo logo={logo} name={name} sizes="180px" />
            </span>
            <span className="flex flex-col grow px-3 lg:px-4 pt-2.5 lg:pt-3 pb-3 lg:pb-3.5 leading-[1.3]">
                <span className="text-[18px] lg:text-[19px] font-bold break-words group-hover:underline underline-offset-4 decoration-1">{name}</span>
                {tagline && <span className="mt-0.5 text-[16px] lg:text-[17px] text-fg-secondary">{tagline}</span>}
                <span className="mt-auto pt-1.5 text-[17px]">{count === 1 ? '1 handheld' : `${count} handhelds`}</span>
            </span>
        </Link>
    );
}
