'use client';

import { type FC } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { Search, Menu, X } from 'lucide-react';
import { useSearch } from '../ui/SearchContext';
import { usePathname } from 'next/navigation';
import ProfileIcon from '../player/ProfileIcon';
import { FaceButtons, pageFor } from './DesktopHeader';

interface MobileTopBarProps {
  onMenuClick: () => void;
  isSidebarOpen: boolean;
}

/* Phone header, on the design system: the mark and name on the left, search and menu as
 * two square icon buttons on the right, and the page colour as the bottom line. */
const MobileTopBar: FC<MobileTopBarProps> = ({ onMenuClick, isSidebarOpen }) => {
  const { openSearch } = useSearch();
  const pathname = usePathname();
  const icon = 'h-10 w-10 flex items-center justify-center text-fg-secondary hover:text-fg transition-colors duration-150';

  return (
    <header
      data-site-header
      data-page={pageFor(pathname)}
      className="z-50 h-14 md:hidden bg-surface-page border-b border-page flex items-center justify-between pl-4 pr-2 shrink-0"
    >
      <Link href="/" className="flex items-center gap-2.5 min-h-[44px]" aria-label="The Retro Circuit, home">
        <FaceButtons />
        <span className="font-pixel text-[11px] leading-none text-fg">
          RETRO CIRCUIT<span className="text-page">_</span>
        </span>
      </Link>

      <div className="flex items-center">
        <button type="button" onClick={openSearch} className={icon} aria-label="Search">
          <Search size={20} strokeWidth={1.5} />
        </button>
        <ProfileIcon className="h-10 w-10" />
        <button
          type="button"
          onClick={onMenuClick}
          className={icon}
          aria-label={isSidebarOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isSidebarOpen}
        >
          {isSidebarOpen ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}
        </button>
      </div>
    </header>
  );
};

export default MobileTopBar;
