import Link from '../ui/HoverPrefetchLink';
import Tile from '../look/Tile';
import { whole } from '../look/styles';
import { money } from '../../lib/utils/money';

/* One handheld in a listing: its photo on the colour of its kind (the colour its own page wears),
 * then name, brand, year and price. */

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
    /** `consoles.device_category`: picks the colour behind the photo. */
    kind?: string | null;
}

const OS_LABEL: Record<string, string> = { android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS', proprietary: 'Own OS' };

export function osLabel(os?: string | null) {
    if (!os) return null;
    return OS_LABEL[os.toLowerCase()] ?? os.charAt(0).toUpperCase() + os.slice(1);
}

export default function DeviceCard({ d, priority = false, showBrand = true }: { d: CardDevice; priority?: boolean; showBrand?: boolean }) {
    return (
        <Link href={`/consoles/${d.slug}`} className="group flex flex-col border border-line hover:border-fg-secondary transition-colors text-fg">
            <Tile
                src={d.image}
                alt={d.name}
                kind={d.kind}
                priority={priority}
                sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 45vw"
                className="aspect-[4/3]"
                pad="p-3.5 lg:p-5"
            />
            <span className="flex flex-col grow px-3 lg:px-4 pt-2.5 lg:pt-3 pb-3 lg:pb-3.5 leading-[1.3]">
                <span className="text-[18px] lg:text-[19px] font-bold break-words group-hover:underline underline-offset-4 decoration-1">{whole(d.name)}</span>
                <span className="text-[16px] lg:text-[17px] text-fg-secondary">{[showBrand && d.brand, d.year].filter(Boolean).join(', ')}</span>
                {d.price ? <span title="Launch price" className="mt-auto pt-1.5 text-[18px] lg:text-[19px]"><span className="sr-only">Launch price </span>{money(d.price)}</span> : null}
            </span>
        </Link>
    );
}
