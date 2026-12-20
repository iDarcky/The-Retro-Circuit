import Link from '../ui/HoverPrefetchLink';
import { FaceButtons } from '../layout/DesktopHeader';
import { JumpLink } from './JumpLink';
import { AwardsMenu } from './AwardsMenu';

const LINKS = [
    { to: 'main-awards', label: 'Awards' },
    { to: 'circuit-specials', label: 'Specials' },
    { to: 'golden-d-pad', label: 'Golden D-Pad' },
    { to: 'hall-of-fame', label: 'Hall of fame' },
];

/** Phones get every section behind a menu button (owner, 18 Dec). */
const MENU = [
    { to: 'opening', label: 'Back to the top' },
    { to: 'main-awards', label: 'The main awards' },
    { to: 'circuit-specials', label: 'The Circuit specials' },
    { to: 'golden-d-pad', label: 'The Golden D-Pad' },
    { to: 'all-the-winners', label: 'All the winners' },
    { to: 'every-handheld', label: 'Every handheld of the year' },
    { to: 'hall-of-fame', label: 'The hall of fame' },
];

/**
 * The awards page runs without the site header. This bar stays on top while you scroll:
 * the logo on the left goes home, the links on the right jump to the page's sections. On phones
 * the links move into a menu. The countdown before the page opens has no sections, so no links.
 */
export function AwardsTopBar({ sections = true }: { sections?: boolean }) {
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
            {sections && <AwardsMenu items={MENU} />}
            {sections && <nav aria-label="Awards sections" className="hidden md:flex items-stretch">
                {LINKS.map((l) => (
                    <JumpLink
                        key={l.to}
                        to={l.to}
                        className={`flex items-center px-3 md:px-5 border-l border-line-strong font-mono text-ds-caption text-fg-secondary hover:bg-fg hover:text-surface-page whitespace-nowrap`}
                    >
                        {l.label}
                    </JumpLink>
                ))}
            </nav>}
        </header>
    );
}
