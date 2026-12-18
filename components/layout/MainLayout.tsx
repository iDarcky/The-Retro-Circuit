'use client';

import { useState, useEffect, useRef, type FC, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useSearch } from '../ui/SearchContext';
import MobileBottomNav from './MobileBottomNav';
import MobileTopBar from './MobileTopBar';
import DesktopHeader from './DesktopHeader';
import { MobileSidebar } from './MobileSidebar';
import { isAdminTakeover, isAwardsTakeover } from './SiteChromeOnly';

// --- MAIN LAYOUT ---

const MainLayout: FC<{ children: ReactNode }> = ({ children }) => {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const { openSearch } = useSearch();

  // Close sidebar on route change (mobile)
  const pathname = usePathname();
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) { setSeenPath(pathname); setSidebarOpen(false); }

  // Every page opens at the top. The site scrolls inside the div below, not the window,
  // so Next's own scroll-to-top and the browser's scroll restoration never touch it:
  // leaving an article half-way down kept that offset on /news, and pressing Back from a
  // console dropped you at the top of the list. So we do both by hand: remember each
  // page's offset as you scroll, open new pages at the top, and put Back/Forward where
  // you left. Query-only changes (filters) keep their place; #anchors are left alone.
  const scrollRoot = useRef<HTMLDivElement>(null);
  const cameFromHistory = useRef(false);
  useEffect(() => {
      const onPop = () => { cameFromHistory.current = true; };
      window.addEventListener('popstate', onPop);
      return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
      const root = scrollRoot.current;
      if (!root) return;
      let t: ReturnType<typeof setTimeout> | undefined;
      const save = () => {
          clearTimeout(t);
          t = setTimeout(() => {
              try { sessionStorage.setItem(`scroll:${window.location.pathname}`, String(Math.round(root.scrollTop))); } catch { /* private mode */ }
          }, 120);
      };
      root.addEventListener('scroll', save, { passive: true });
      return () => { clearTimeout(t); root.removeEventListener('scroll', save); };
  }, []);
  useEffect(() => {
      const root = scrollRoot.current;
      if (!root || window.location.hash) return;
      const fromHistory = cameFromHistory.current;
      cameFromHistory.current = false;
      let saved = 0;
      if (fromHistory) {
          try { saved = Number(sessionStorage.getItem(`scroll:${window.location.pathname}`)) || 0; } catch { /* ignore */ }
      }
      if (!saved) {
          root.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          return;
      }
      // The page may still be filling in (filters restored from the URL, images), so keep
      // trying for a moment until it is tall enough to reach the old offset.
      let tries = 0;
      let raf = 0;
      const restore = () => {
          root.scrollTo({ top: saved, behavior: 'instant' as ScrollBehavior });
          if (Math.abs(root.scrollTop - saved) > 2 && tries++ < 30) raf = requestAnimationFrame(restore);
      };
      restore();
      return () => cancelAnimationFrame(raf);
  }, [pathname]);

  // The admin takes over the whole window: no site header, menus or bottom dock.
  if (isAdminTakeover(pathname)) {
    return (
      <div className="h-screen flex flex-col overflow-hidden bg-surface-page">
        <div ref={scrollRoot} data-scroll-root className="flex-1 min-h-0 flex flex-col [&>*]:min-h-0">{children}</div>
      </div>
    );
  }

  // The yearly awards page runs full screen too: no header or dock, the page brings its own logo.
  if (isAwardsTakeover(pathname)) {
    return (
      <div className="h-screen flex flex-col overflow-hidden bg-surface-page">
        <div ref={scrollRoot} data-scroll-root className="awards-scroll flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar">{children}</div>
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
        <div ref={scrollRoot} data-scroll-root className="flex-1 overflow-y-auto custom-scrollbar bg-bg-primary pb-24 md:pb-0 flex flex-col min-h-0">
             {children}
        </div>

        {/* Floating Mobile Bottom Dock */}
        <MobileBottomNav />
      </main>

    </div>
  );
};

export default MainLayout;
