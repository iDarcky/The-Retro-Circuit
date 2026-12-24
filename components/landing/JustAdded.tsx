import Link from '../ui/HoverPrefetchLink';
import Tile from '../look/Tile';
import { money } from '../../lib/utils/money';
import { type HomeDevice } from './home-types';

function Item({ d, hidden = false }: { d: HomeDevice; hidden?: boolean }) {
    return (
        <Link
            href={`/consoles/${d.slug}`}
            tabIndex={hidden ? -1 : undefined}
            aria-hidden={hidden || undefined}
            className="shrink-0 flex items-stretch border-r border-line hover:bg-surface-raised focus-visible:!outline-offset-[-3px] transition-colors"
        >
            <Tile src={d.image} kind={d.kind} sizes="84px" pad="p-2" className="w-[84px] min-h-[76px] shrink-0" />
            <span className="px-4 lg:px-5 self-center leading-[1.3] whitespace-nowrap">
                <span className="block text-[18px] font-bold">{d.label}</span>
                <span className="block text-[17px] text-fg-secondary">
                    {[d.screenIn ? `${d.screenIn}"` : null, d.price ? money(d.price) : null].filter(Boolean).join(', ') || 'See specs'}
                </span>
            </span>
        </Link>
    );
}

/**
 * The newest consoles as a strip that drifts sideways on its own and pauses under the
 * pointer. The list is drawn four times so the loop is seamless; the copy is hidden from screen
 * readers and the keyboard. With reduced motion it is a plain sideways-scrolling row.
 */
export default function JustAdded({ devices }: { devices: HomeDevice[] }) {
    // Each half of the track holds the list twice, so one half is always wider than the
    // screen and the loop never shows a gap. About 9 seconds per handheld: slow enough to read.
    const half = [...devices, ...devices];
    const seconds = half.length * 9;
    return (
        <div className="relative bg-surface-page text-fg border-b border-line flex flex-wrap sm:flex-nowrap items-stretch">
            <h2 className="w-full sm:w-auto shrink-0 flex items-center gap-3 px-5 lg:px-8 py-2 sm:py-0 text-[18px] font-bold sm:border-r border-line whitespace-nowrap">
                <span className="w-2.5 h-2.5 bg-status-success motion-safe:animate-pulse" aria-hidden />
                Just added
            </h2>
            <div className="group basis-full sm:basis-0 flex-1 min-w-0 overflow-x-auto motion-safe:overflow-hidden no-scrollbar">
                <div
                    className="flex w-max motion-safe:animate-[stripLoop_linear_infinite] group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]"
                    style={{ animationDuration: `${seconds}s` }}
                >
                    {devices.map((d) => <Item key={d.slug} d={d} />)}
                    <span className="hidden motion-safe:contents">
                        {[...devices, ...half].map((d, i) => <Item key={`${d.slug}-${i}`} d={d} hidden />)}
                    </span>
                </div>
            </div>
        </div>
    );
}
