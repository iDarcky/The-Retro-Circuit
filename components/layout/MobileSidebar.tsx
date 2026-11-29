'use client';

import { type FC } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { NAV_ITEMS, isActiveFor } from './DesktopHeader';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  openSearch: () => void;
}

/* Phone menu, on the design system: a plain panel from the right with the same sections
 * as the desktop header, the current one marked in its page colour. */
export const MobileSidebar: FC<MobileSidebarProps> = ({ isOpen, onClose, openSearch }) => {
  const pathname = usePathname();
  const items = [{ name: 'Home', path: '/', page: 'home' }, ...NAV_ITEMS];

  return (
    <>
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-[50] bg-surface-page/80" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        aria-label="Menu"
        aria-hidden={!isOpen}
        className={`md:hidden fixed top-0 right-0 z-[60] h-[100dvh] w-full sm:w-96 flex flex-col bg-surface-page border-l border-line
                    transition-transform duration-200 ease-out motion-reduce:transition-none ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="h-14 shrink-0 flex items-center justify-between pl-4 pr-2 border-b border-line">
          <span className="font-pixel text-[11px] leading-none text-fg">Menu</span>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 flex items-center justify-center text-fg-secondary hover:text-fg transition-colors"
            aria-label="Close menu"
          >
            <X size={22} strokeWidth={1.5} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto">
          <button
            type="button"
            onClick={() => { onClose(); openSearch(); }}
            className="w-full flex items-center gap-3 px-4 h-14 border-b border-line text-left text-fg-secondary hover:text-fg hover:bg-surface-card transition-colors"
          >
            <Search size={18} strokeWidth={1.5} />
            <span className="text-ds-body">Search every handheld</span>
          </button>

          <ul>
            {items.map((item) => {
              const active = item.path === '/' ? pathname === '/' : isActiveFor(item.path, pathname);
              return (
                <li key={item.path} data-page={item.page}>
                  <Link
                    href={item.path}
                    onClick={onClose}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 px-4 h-16 border-b border-line transition-colors ${
                      active ? 'text-fg bg-surface-card' : 'text-fg-secondary hover:text-fg hover:bg-surface-card'
                    }`}
                  >
                    <span className={`h-2 w-2 shrink-0 ${active ? 'bg-page' : 'bg-transparent'}`} aria-hidden="true" />
                    <span className="font-pixel text-[13px] leading-none">{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-line shrink-0">
          <Link
            href="/finder"
            onClick={onClose}
            className="flex items-center justify-center h-12 border border-fg-muted text-fg font-mono text-ds-label hover:bg-fg hover:text-surface-page transition-colors"
          >
            Help me pick
          </Link>
        </div>
      </aside>
    </>
  );
};
