'use client';

import { useState, useEffect, useRef, type FC, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useSearch } from '../ui/SearchContext';
import MobileBottomNav from './MobileBottomNav';
import MobileTopBar from './MobileTopBar';
import DesktopHeader from './DesktopHeader';
import { MobileSidebar } from './MobileSidebar';
import { isAdminTakeover } from './SiteChromeOnly';

// --- MAIN LAYOUT ---

const MainLayout: FC<{ children: ReactNode }> = ({ children }) => {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const { openSearch } = useSearch();

  // Close sidebar on route change (mobile)
  const pathname = usePathname();
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) { setSeenPath(pathname); setSidebarOpen(false); }

  // Every page opens at the top. The site scrolls inside the div below, not the window,
  // so Next's own scroll-to-top never touched it: leaving an article half-way down kept
  // that scroll offset on /news. Query-only changes (filters) keep their place, and a
  // link to an #anchor is left to the browser.
  const scrollRoot = useRef<HTMLDivElement>(null);
  useEffect(() => {
      if (window.location.hash) return;
      scrollRoot.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  // The admin takes over the whole window: no site header, menus or bottom dock.
  if (isAdminTakeover(pathname)) {
    return (
      <div className="h-screen flex flex-col overflow-hidden bg-surface-page">
        <div ref={scrollRoot} data-scroll-root className="flex-1 min-h-0 flex flex-col [&>*]:min-h-0">{children}</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col relative overflow-hidden bg-bg-primary">
      
      {/* BACKGROUND GRID */}

      {/* MOBILE HEADER (z-40) */}
      <MobileTopBar 
        onMenuClick={() => setSidebarOpen(!isSidebarOpen)} 
        isSidebarOpen={isSidebarOpen}
      />

      {/* DESKTOP HEADER (New Top Nav) */}
      <DesktopHeader />

      {/* MOBILE SIDEBAR (Refactored) */}
      <MobileSidebar
        isOpen={isSidebarOpen}
        onClose={() => setSidebarOpen(false)}
        openSearch={openSearch}
      />

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 relative z-10 flex flex-col min-h-0">
        {/* Scrollable Content Container */}
        <div ref={scrollRoot} data-scroll-root className="flex-1 overflow-y-auto custom-scrollbar bg-bg-primary/80 pb-24 md:pb-0 flex flex-col min-h-0">
             {children}
        </div>

        {/* Floating Mobile Bottom Dock */}
        <MobileBottomNav />
      </main>

    </div>
  );
};

export default MainLayout;
