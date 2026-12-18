import Link from '../ui/HoverPrefetchLink';
import { FaceButtons } from '../layout/DesktopHeader';

/** The awards page runs without the site header; this logo, fixed top right, is the way home. */
export function AwardsLogo() {
    return (
        <Link
            href="/"
            className="fixed top-0 right-0 z-50 flex items-center gap-3 h-[41px] px-4 bg-surface-page border-l border-b border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-fg"
        >
            <FaceButtons />
            <span className="hidden md:inline font-pixel text-ds-caption leading-none text-fg whitespace-nowrap">
                RETRO CIRCUIT<span className="text-page">_</span>
            </span>
            <span className="sr-only">The Retro Circuit home</span>
        </Link>
    );
}
