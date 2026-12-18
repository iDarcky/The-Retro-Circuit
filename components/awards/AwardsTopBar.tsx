import Link from '../ui/HoverPrefetchLink';
import { FaceButtons } from '../layout/DesktopHeader';

const LINKS = [
    { href: '#main-awards', label: 'Awards', mobile: true },
    { href: '#circuit-specials', label: 'Specials' },
    { href: '#golden-d-pad', label: 'Golden D-Pad' },
    { href: '#hall-of-fame', label: 'Hall of fame', mobile: true },
];

/**
 * The awards page runs without the site header. This bar stays on top while you scroll:
 * the logo on the left goes home, the links on the right jump to the page's sections.
 */
export function AwardsTopBar() {
    return (
        <header data-awards-topbar className="sticky top-0 z-50 flex items-stretch justify-between h-12 bg-surface-page border-b border-line-strong">
            <Link
                href="/"
                className="group flex items-center gap-3 px-4 md:px-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-fg"
            >
                <FaceButtons />
                <span className="font-pixel text-ds-caption leading-none text-fg whitespace-nowrap">
                    RETRO CIRCUIT<span className="text-page">_</span>
                </span>
            </Link>
            <nav aria-label="Awards sections" className="flex items-stretch">
                {LINKS.map((l) => (
                    <a
                        key={l.href}
                        href={l.href}
                        className={`${l.mobile ? 'flex' : 'hidden md:flex'} items-center px-3 md:px-5 border-l border-line-strong font-mono text-ds-caption text-fg-secondary hover:bg-fg hover:text-surface-page whitespace-nowrap`}
                    >
                        {l.label}
                    </a>
                ))}
            </nav>
        </header>
    );
}
