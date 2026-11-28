'use client';

import { type FC } from 'react';
import Link from 'next/link';
import { IconSearch, IconMenu, IconClose } from '../ui/Icons';
import { useSearch } from '../ui/SearchContext';
import { usePathname } from 'next/navigation';
import { FaceButtons, pageFor } from './DesktopHeader';

interface MobileTopBarProps {
  onMenuClick: () => void;
  isSidebarOpen: boolean;
}

const MobileTopBar: FC<MobileTopBarProps> = ({ onMenuClick, isSidebarOpen }) => {
  const { openSearch } = useSearch();
  const pathname = usePathname();

  return (
    <>
      <header data-site-header data-page={pageFor(pathname)} className="z-50 h-14 md:hidden bg-surface-page border-b-2 border-page flex items-center justify-between pr-1 shrink-0">
        {/* Left Container */}
        <div className="flex items-center h-full">
            {/* Logo */}
            <div className="flex items-center h-full hover:bg-surface-card transition-colors duration-150 border-r border-line">
                <Link href="/" className="flex items-center gap-2.5 group min-h-[44px] px-3 h-full">
                    <FaceButtons />
                    <span className="font-pixel text-ds-caption leading-tight text-fg">
                        RETRO CIRCUIT
                        <span className="ds-cursor text-page">_</span>
                    </span>
                </Link>
            </div>

        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1">
            <button
                onClick={openSearch}
                className="flex items-center gap-2 border border-line bg-surface-raised px-2.5 h-9
                           text-fg-muted hover:text-fg hover:border-page transition-colors duration-150"
                aria-label="Search the database"
            >
                <IconSearch className="w-4 h-4" />
                <span className="font-mono text-ds-caption uppercase">Search</span>
            </button>
            <button 
                onClick={onMenuClick}
                className="text-fg-secondary hover:text-fg transition-colors duration-150 min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Menu"
            >
                {isSidebarOpen ? <IconClose className="w-6 h-6" /> : <IconMenu className="w-6 h-6" />}
            </button>
        </div>
      </header>
    </>
  );
};

export default MobileTopBar;
