import { CroppedPhoto } from '../../console-v2/Photo';
import type { Item } from './data';

/** A handheld's own photo at a size that gives every shape the same weight: `--size` is the side of
 *  a square with the same area, so a tall one gets taller and a wide one wider. */
export default function Pic({ item, eager, className = '' }: { item: Item; eager?: boolean; className?: string }) {
    const r = item.photo?.meta?.ratio ?? 1.6, k = Math.sqrt(r);
    return (
        <span className={`idea-pic relative block overflow-hidden shrink-0 ${className}`} style={{ width: `calc(var(--size) * ${k.toFixed(3)})`, aspectRatio: String(r) }}>
            {item.photo && <CroppedPhoto url={item.photo.url} meta={item.photo.meta} alt="" eager={eager} />}
        </span>
    );
}
