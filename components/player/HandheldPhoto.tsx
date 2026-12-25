import { CroppedPhoto } from '../console-v2/Photo';
import type { Handheld } from '../../lib/players/types';

/** A pixel handheld for one that has no photo (or is not in our catalogue). */
function Stand({ className = '' }: { className?: string }) {
    return (
        <svg viewBox="0 0 22 12" shapeRendering="crispEdges" aria-hidden="true" className={className}>
            <path fill="var(--band-ink)" d="M2 0h18v1h1v1h1v8h-1v1h-1v1H2v-1H1v-1H0V2h1V1h1z" />
            <path fill="var(--band-line)" d="M2 1h18v1h1v8h-1v1H2v-1H1V2h1z" />
            <path fill="var(--band-ink)" d="M6 2h10v8H6zM3 4h1v1h1v1H4v1H3V6H2V5h1zM19 4h1v1h-1zM18 6h1v1h-1z" />
        </svg>
    );
}

/** How wide the handheld comes out in its box. */
export const standWidth = (h: Handheld | null) => h?.photo ? `min(100%, calc(var(--tall) * ${h.photo.meta?.ratio ?? 1.6}))` : 'min(100%, 170px)';

/** The handheld standing on the bottom edge of its box, at most `--tall` high. */
export default function HandheldPhoto({ handheld, className = '' }: { handheld: Handheld | null; className?: string }) {
    const photo = handheld?.photo;
    if (!photo) return <span className={`block w-full max-w-[170px] ${className}`}><Stand className="block w-full h-auto" /></span>;
    const ratio = photo.meta?.ratio ?? 1.6;
    return (
        <span
            data-cut={photo.meta?.backdrop === 'clear' ? '' : undefined}
            className={`relative block overflow-hidden ${className}`}
            style={{ width: `min(100%, calc(var(--tall) * ${ratio}))`, aspectRatio: String(ratio) }}
        >
            <CroppedPhoto url={photo.url} meta={photo.meta} alt="" />
        </span>
    );
}
