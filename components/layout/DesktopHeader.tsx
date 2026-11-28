'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSearch } from '../ui/SearchContext';
import { Search } from 'lucide-react';

/* Site header on the design system (see /design). Each section link carries its page
 * colour through data-page, so its underline, and the header's bottom line on that page,
 * use the same token. */
export const NAV_ITEMS = [
  { name: 'Consoles', path: '/consoles', page: 'vault' },
  { name: 'Best of', path: '/best', page: 'best' },
  { name: 'Fabricators', path: '/fabricators', page: 'fabricators' },
  { name: 'VS Mode', path: '/arena', page: 'vs' },
  { name: 'News', path: '/news', page: 'news' },
] as const;

export function pageFor(pathname: string): string {
  return NAV_ITEMS.find((n) => pathname.startsWith(n.path))?.page ?? 'home';
}

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-page focus-visible:-outline-offset-2';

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
      <nav aria-label="Main" className="hidden md:flex h-16 items-stretch divide-x divide-line">
        <Link href="/" className={`group shrink-0 flex items-center gap-3 px-4 lg:px-6 hover:bg-surface-card transition-colors duration-150 ${focus}`}>
          <FaceButtons />
          <span className="hidden lg:inline font-pixel text-ds-caption leading-none text-fg whitespace-nowrap">
            RETRO CIRCUIT<span className="ds-cursor text-page">_</span>
          </span>
          <span className="sr-only lg:hidden">The Retro Circuit</span>
        </Link>

        <div className="flex-1 min-w-0 flex items-center justify-center px-3 lg:px-6">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search the database"
            className={`group h-10 w-10 xl:w-full xl:max-w-sm flex items-center justify-center xl:justify-between bg-surface-raised border border-line xl:px-3 text-fg-muted hover:text-fg hover:border-page transition-colors duration-150 ${focus}`}
          >
            <span className="flex items-center gap-2.5">
              <Search size={16} strokeWidth={1.5} />
              <span className="hidden xl:inline font-mono text-ds-label">Search handhelds, chips, brands</span>
            </span>
            <span className="hidden xl:flex gap-1 font-mono text-ds-caption">
              <kbd className="border border-line px-1.5">⌘</kbd>
              <kbd className="border border-line px-1.5">K</kbd>
            </span>
          </button>
        </div>

        <div className="flex items-stretch shrink-0">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                href={item.path}
                data-page={item.page}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative flex items-center px-3 lg:px-4 xl:px-5 font-mono text-ds-label uppercase whitespace-nowrap transition-colors duration-150 ${isActive ? 'text-fg' : 'text-fg-muted hover:text-fg'} ${focus}`}
              >
                {item.name}
                <span className={`absolute bottom-0 left-3 right-3 lg:left-4 lg:right-4 xl:left-5 xl:right-5 h-[2px] ${item.page === 'vs' ? 'bg-gradient-to-r from-page to-page-2' : 'bg-page'} origin-left transition-transform duration-150 ${isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`} />
              </Link>
            );
          })}
        </div>

        <Link
          href="/finder"
          data-page="home"
          aria-current={pathname.startsWith('/finder') ? 'page' : undefined}
          className={`shrink-0 flex items-center px-4 lg:px-6 font-mono text-ds-label uppercase whitespace-nowrap bg-page text-page-ink hover:bg-fg transition-colors duration-150 ${focus}`}
        >
          Find mine
        </Link>
      </nav>
    </div>
  );
}
