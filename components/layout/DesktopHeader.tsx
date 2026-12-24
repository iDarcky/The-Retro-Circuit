'use client';

import Link from '../ui/HoverPrefetchLink';
import { usePathname } from 'next/navigation';
import { useSearch } from '../ui/SearchContext';
import { Search } from 'lucide-react';
import ProfileIcon from '../player/ProfileIcon';

/* Site header on the design system (see /design). Each section link carries its page
 * colour through data-page, so its underline, and the header's bottom line on that page,
 * use the same token. */
export const NAV_ITEMS = [
  { name: 'Consoles', path: '/consoles', page: 'vault' },
  { name: 'Fabricators', path: '/fabricators', page: 'fabricators' },
  { name: 'VS Mode', path: '/arena', page: 'vs' },
  { name: 'News & Guides', path: '/news', page: 'news' },
] as const;

/** Best of guides live under News & Guides, so /best keeps that tab lit. */
export const isActiveFor = (path: string, pathname: string) =>
  pathname.startsWith(path) || (path === '/news' && pathname.startsWith('/best'));

export function pageFor(pathname: string): string {
  if (pathname.startsWith('/best')) return 'best';
  return NAV_ITEMS.find((n) => pathname.startsWith(n.path))?.page ?? 'home';
}

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-fg focus-visible:outline-offset-2';

/** The four face buttons, the site's small mark, as square pixels. */
export function FaceButtons() {
  const dot = 'w-[6px] h-[6px]';
  return (
    <span aria-hidden className="inline-grid grid-cols-3 gap-px shrink-0 transition-transform duration-500 group-hover:rotate-90 motion-reduce:transition-none">
      <span /><span className={`${dot} bg-[#8b5cf6]`} /><span />
      <span className={`${dot} bg-[#22d3ee]`} /><span /><span className={`${dot} bg-[#ef4444]`} />
      <span /><span className={`${dot} bg-[#fb923c]`} /><span />
    </span>
  );
}

export default function DesktopHeader() {
  const pathname = usePathname();
  const { openSearch } = useSearch();

  return (
    <div data-site-header data-page={pageFor(pathname)} className="sticky top-0 z-50 flex flex-col bg-surface-page border-b-2 border-page">
      <nav aria-label="Main" className="hidden md:flex h-16 items-center gap-6 px-4 lg:px-8">
        <Link href="/" className={`group shrink-0 flex items-center gap-3 h-10 ${focus}`}>
          <FaceButtons />
          <span className="hidden lg:inline font-pixel text-ds-caption leading-none text-fg whitespace-nowrap">
            RETRO CIRCUIT<span className="text-page">_</span>
          </span>
          <span className="sr-only lg:hidden">The Retro Circuit</span>
        </Link>

        <div className="flex-1 flex items-center justify-center gap-6 lg:gap-9">
          {NAV_ITEMS.map((item) => {
            const isActive = isActiveFor(item.path, pathname);
            return (
              <Link
                key={item.path}
                href={item.path}
                data-page={item.page}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative py-1 font-pixel text-[11px] lg:text-[12px] leading-none whitespace-nowrap transition-colors duration-150 ${isActive ? 'text-fg' : 'text-fg-muted hover:text-fg'} ${focus}`}
              >
                {item.name}
                <span className={`absolute -bottom-1.5 left-0 right-0 h-[2px] ${item.page === 'vs' ? 'bg-gradient-to-r from-page to-page-2' : 'bg-page'} origin-left transition-transform duration-200 ease-out ${isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`} />
              </Link>
            );
          })}
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search (Command K)"
            title="Search  ⌘K"
            className={`h-10 w-10 flex items-center justify-center text-fg-muted hover:text-fg border border-transparent hover:border-line transition-colors duration-150 ${focus}`}
          >
            <Search size={20} strokeWidth={1.5} />
          </button>
          <Link
            href="/finder"
            aria-current={pathname.startsWith('/finder') ? 'page' : undefined}
            className={`h-10 flex items-center gap-2 px-4 font-mono text-ds-label whitespace-nowrap border border-fg-muted text-fg hover:bg-fg hover:text-surface-page hover:border-fg transition-colors duration-150 ${focus}`}
          >
            Find my handheld
          </Link>
          <ProfileIcon className={`h-10 w-10 ${focus}`} />
        </div>
      </nav>
    </div>
  );
}
