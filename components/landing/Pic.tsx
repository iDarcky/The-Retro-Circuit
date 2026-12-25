import { CroppedPhoto } from '../console-v2/Photo';
import type { HomeItem } from './home-types';

/** A handheld's own photo, at a size that gives every shape the same weight: `--size` is the side of
 *  a square with the same area, so a tall one comes out taller and a wide one wider. */
export default function Pic({ item, eager = false }: { item: HomeItem; eager?: boolean }) {
    const ratio = item.photo.meta?.ratio ?? 1.6;
    return (
        <span className="home-pic" style={{ width: `calc(var(--size) * ${Math.sqrt(ratio).toFixed(3)})`, aspectRatio: String(ratio) }}>
            <CroppedPhoto url={item.photo.url} meta={item.photo.meta} alt="" eager={eager} />
        </span>
    );
}
