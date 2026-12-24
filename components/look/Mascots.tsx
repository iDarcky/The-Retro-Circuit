import Mascot, { mascotColumns } from '../console-v2/Mascot';
import type { Kind } from '../console-v2/kind';

/** Mascots standing side by side on the bottom edge of a band, all drawn at one pixel size. */
export default function Mascots({ kinds, className = '' }: { kinds: Kind[]; className?: string }) {
    return (
        <div aria-hidden="true" className={`flex items-end gap-5 lg:gap-8 pl-14 [--px:2.6px] sm:[--px:4px] lg:[--px:5px] ${className}`}>
            {kinds.map((k) => (
                <div key={k} className="shrink-0" style={{ width: `calc(${mascotColumns(k)} * var(--px))` }}><Mascot kind={k} /></div>
            ))}
        </div>
    );
}
