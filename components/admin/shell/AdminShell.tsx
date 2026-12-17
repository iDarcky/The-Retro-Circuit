'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from './AdminLink';
import RefreshSiteButton from './RefreshSiteButton';
import { usePathname } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen, ChevronDown, ExternalLink } from 'lucide-react';
import { ADMIN_MAIN, ADMIN_MORE, type AdminNavItem } from '../../../lib/config/admin-nav';
import { markOwnerBrowser } from '../../../lib/analytics/events';

/* The admin owns the whole window (the site header, footer and menus are switched off in
 * MainLayout for /admin). Left: the sidebar. Right: one scrolling work area.
 *
 * Focus mode hides the sidebar and narrows the work area to one column, for editing in a
 * half-width window next to a maker's site. Remembered per browser; Esc leaves it. */
type FocusCtx = { focus: boolean; setFocus: (v: boolean) => void };
const FocusContext = createContext<FocusCtx>({ focus: false, setFocus: () => {} });
export const useAdminFocus = () => useContext(FocusContext);

const SIDEBAR_KEY = 'admin-sidebar';
const FOCUS_KEY = 'admin-focus';

function NavLink({ item, collapsed, active }: { item: AdminNavItem; collapsed: boolean; active: boolean }) {
    const Icon = item.icon;
    const cls = `relative flex items-center gap-3 h-9 mx-2 ${collapsed ? 'justify-center px-0' : 'px-3'} text-ds-label font-normal transition-colors ${
        active ? 'bg-surface-raised text-fg' : 'text-fg-secondary hover:text-fg hover:bg-surface-card'
    }`;
    const inner = (
        <>
            {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-page" aria-hidden="true" />}
            <Icon size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">{item.label}</span>}
            {!collapsed && item.soon && <span className="ml-auto text-ds-caption text-fg-muted">Later</span>}
        </>
    );
    if (item.soon) return <span className={`${cls} cursor-default opacity-60`} title={`${item.label}: coming later`}>{inner}</span>;
    return <Link href={item.href} className={cls} aria-current={active ? 'page' : undefined} title={collapsed ? item.label : undefined}>{inner}</Link>;
}

/** Asks for a reload once a newer deploy is live: checks /build-id when the tab comes back
 * into view and every 10 minutes while it is open. */
function useNewDeploy(buildId: string): boolean {
    const [stale, setStale] = useState(false);
    useEffect(() => {
        if (buildId === 'dev') return;
        let stopped = false;
        const check = async () => {
            if (stopped || document.visibilityState !== 'visible') return;
            try {
                const res = await fetch(`/build-id?t=${Date.now()}`, { cache: 'no-store' });
                if (!res.ok) return;
                const { id } = await res.json();
                if (id && id !== 'dev' && id !== buildId) setStale(true);
            } catch { /* offline: try again later */ }
        };
        const timer = window.setInterval(check, 10 * 60 * 1000);
        document.addEventListener('visibilitychange', check);
        window.addEventListener('focus', check);
        return () => { stopped = true; window.clearInterval(timer); document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check); };
    }, [buildId]);
    return stale;
}

export default function AdminShell({ children, buildId = 'dev', isPreview = false }: { children: ReactNode; buildId?: string; isPreview?: boolean }) {
    const newDeploy = useNewDeploy(buildId);
    const pathname = usePathname() ?? '';
    const [collapsed, setCollapsed] = useState(false);
    const [focus, setFocusState] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);
    const scroller = useRef<HTMLDivElement>(null);

    // Only admins get here, so this browser is the owner's: their clicks and visits stop counting.
    useEffect(() => { markOwnerBrowser(); }, []);

    // Read after mount: the server can't see localStorage, and reading it in the first
    // render would make the server and browser HTML differ.
    useEffect(() => {
        try {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only setting, read once after mount
            setCollapsed(localStorage.getItem(SIDEBAR_KEY) === 'collapsed');
            setFocusState(localStorage.getItem(FOCUS_KEY) === 'on');
        } catch { /* private mode: defaults are fine */ }
    }, []);

    // A new screen opens at the top.
    useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [pathname]);

    const toggleCollapsed = () => setCollapsed(c => {
        try { localStorage.setItem(SIDEBAR_KEY, !c ? 'collapsed' : 'open'); } catch { /* ignore */ }
        return !c;
    });
    const setFocus = useCallback((v: boolean) => {
        setFocusState(v);
        try { localStorage.setItem(FOCUS_KEY, v ? 'on' : 'off'); } catch { /* ignore */ }
    }, []);

    // Focus only means something on an editor; lists always get the full layout.
    const isEditor = /^\/admin\/(consoles|fabricators)\/[^/]+/.test(pathname) || pathname === '/admin/kit';
    const focusOn = focus && isEditor;

    useEffect(() => {
        if (!focusOn) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFocus(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [focusOn, setFocus]);

    const isActive = (item: AdminNavItem) =>
        item.href === '/admin' ? pathname === '/admin' : pathname === item.href || pathname.startsWith(item.href + '/');
    const moreActive = ADMIN_MORE.some(isActive);
    const showMore = moreOpen || moreActive;

    return (
        <FocusContext.Provider value={{ focus: focusOn, setFocus }}>
            <div data-page="home" data-admin className="flex flex-1 min-h-0 bg-surface-page text-fg">
                {!focusOn && (
                    <aside className={`hidden md:flex flex-col shrink-0 border-r border-line bg-surface-page transition-[width] duration-150 ${collapsed ? 'w-[60px]' : 'w-[232px]'}`}
                        aria-label="Admin">
                        <div className={`flex items-center h-14 border-b border-line ${collapsed ? 'justify-center' : 'justify-between pl-5 pr-2'}`}>
                            {!collapsed && (
                                <Link href="/admin" className="font-pixel text-[11px] leading-none bg-gradient-to-r from-page to-page-2 bg-clip-text text-transparent whitespace-nowrap">
                                    Circuit admin
                                </Link>
                            )}
                            <button type="button" onClick={toggleCollapsed}
                                className="w-9 h-9 flex items-center justify-center text-fg-muted hover:text-fg hover:bg-surface-card"
                                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
                                {collapsed ? <PanelLeftOpen size={16} strokeWidth={1.5} /> : <PanelLeftClose size={16} strokeWidth={1.5} />}
                            </button>
                        </div>
                        <nav className="flex-1 overflow-y-auto py-3 flex flex-col gap-0.5">
                            {ADMIN_MAIN.map(item => <NavLink key={item.href} item={item} collapsed={collapsed} active={isActive(item)} />)}
                            {!collapsed && (
                                <button type="button" onClick={() => setMoreOpen(o => !o)} aria-expanded={showMore}
                                    className="flex items-center gap-2 h-9 mx-2 px-3 mt-3 text-ds-caption text-fg-muted hover:text-fg">
                                    More
                                    <ChevronDown size={14} strokeWidth={1.5} className={`transition-transform ${showMore ? '' : '-rotate-90'}`} />
                                </button>
                            )}
                            {(collapsed || showMore) && ADMIN_MORE.map(item => <NavLink key={item.href} item={item} collapsed={collapsed} active={isActive(item)} />)}
                        </nav>
                        <div className="border-t border-line py-2">
                            <RefreshSiteButton iconOnly={collapsed}
                                className={`w-[calc(100%-1rem)] flex items-center gap-3 h-9 mx-2 ${collapsed ? 'justify-center' : 'px-3'} text-ds-label font-normal text-fg-secondary hover:text-fg hover:bg-surface-card disabled:opacity-60`} />
                            <Link href="/" className={`flex items-center gap-3 h-9 mx-2 ${collapsed ? 'justify-center' : 'px-3'} text-ds-label font-normal text-fg-secondary hover:text-fg hover:bg-surface-card`}
                                title={collapsed ? 'Back to the site' : undefined}>
                                <ExternalLink size={16} strokeWidth={1.5} aria-hidden="true" />
                                {!collapsed && 'Back to the site'}
                            </Link>
                        </div>
                    </aside>
                )}

                <div ref={scroller} className="flex-1 min-w-0 overflow-y-auto custom-scrollbar">
                    {isPreview && (
                        <div role="note" className="px-4 md:px-8 py-2 border-b border-status-warning bg-surface-raised text-ds-caption text-status-warning">
                            Test copy of the admin. Edits here save to the real database, but the live site doesn&rsquo;t refresh from here.
                            Edit in the live admin: <a href="https://theretrocircuit.com/admin" className="underline hover:text-fg">theretrocircuit.com/admin</a>
                        </div>
                    )}
                    {newDeploy && (
                        <div role="alert" className="sticky top-0 z-20 px-4 md:px-8 py-2 flex flex-wrap items-center gap-3 border-b border-status-warning bg-surface-raised text-ds-caption text-fg">
                            <span>The site was updated since this page opened. Reload before you keep editing, or your next save may fail.</span>
                            <button type="button" onClick={() => window.location.reload()}
                                className="h-8 px-3 border border-fg-muted text-ds-label text-fg hover:bg-fg hover:text-surface-page">
                                Reload
                            </button>
                        </div>
                    )}
                    {/* Phones and narrow windows get a row of links instead of the sidebar, with the
                        way back to the site pinned at the right so it never scrolls out of view. */}
                    {!focusOn && (
                        <div className="md:hidden flex border-b border-line">
                            <nav className="flex-1 min-w-0 flex gap-1 overflow-x-auto px-3 py-2" aria-label="Admin">
                                {[...ADMIN_MAIN, ...ADMIN_MORE].filter(i => !i.soon).map(item => (
                                    <Link key={item.href} href={item.href}
                                        className={`shrink-0 px-3 h-9 flex items-center text-ds-label border ${isActive(item) ? 'border-fg text-fg' : 'border-line text-fg-secondary'}`}>
                                        {item.label}
                                    </Link>
                                ))}
                                <RefreshSiteButton className="shrink-0 px-3 h-9 flex items-center gap-2 text-ds-label border border-line text-fg-secondary disabled:opacity-60" />
                            </nav>
                            <Link href="/" className="shrink-0 flex items-center gap-2 px-3 border-l border-line text-ds-label font-normal text-fg-secondary hover:text-fg hover:bg-surface-card"
                                aria-label="Back to the site" title="Back to the site">
                                <ExternalLink size={16} strokeWidth={1.5} aria-hidden="true" />
                                Site
                            </Link>
                        </div>
                    )}
                    {focusOn ? <div className="mx-auto w-full max-w-[720px]">{children}</div> : children}
                </div>
            </div>
        </FocusContext.Provider>
    );
}
