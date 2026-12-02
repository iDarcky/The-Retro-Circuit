'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ADMIN_MAIN, ADMIN_MORE, type AdminNavItem } from '../../../lib/config/admin-nav';

/* Focus mode: the editor alone, in one narrow column, for working beside the maker's
 * website in a half-width window. It is a fixed layer over the whole page (site header,
 * sidebar and footer included) rather than a layout change, so nothing behind it has to
 * know about it. Remembered per browser. */
type FocusCtx = { focus: boolean; setFocus: (v: boolean) => void };
const FocusContext = createContext<FocusCtx>({ focus: false, setFocus: () => {} });
export const useAdminFocus = () => useContext(FocusContext);

const SIDEBAR_KEY = 'admin-sidebar';
const FOCUS_KEY = 'admin-focus';

function NavLink({ item, collapsed, active }: { item: AdminNavItem; collapsed: boolean; active: boolean }) {
    const cls = `flex items-center gap-3 h-10 border-l-2 transition-colors ${collapsed ? 'justify-center px-0' : 'px-5'} ${
        active ? 'border-page bg-violet-500/10 text-fg' : 'border-transparent text-fg-secondary hover:text-fg hover:bg-surface-raised'
    }`;
    const inner = (
        <>
            <span className="w-4 text-center font-mono text-ds-label shrink-0" aria-hidden="true">{item.icon}</span>
            {!collapsed && <span className="text-ds-label font-normal truncate">{item.label}</span>}
            {!collapsed && item.soon && (
                <span className="ml-auto font-mono text-ds-caption text-fg-muted border border-line px-1.5">later</span>
            )}
        </>
    );
    if (item.soon) {
        return <span className={`${cls} cursor-default opacity-70`} title={`${item.label}: coming later`}>{inner}</span>;
    }
    return (
        <Link href={item.href} className={cls} aria-current={active ? 'page' : undefined} title={collapsed ? item.label : undefined}>
            {inner}
        </Link>
    );
}

export default function AdminShell({ children }: { children: ReactNode }) {
    const pathname = usePathname() ?? '';
    const [collapsed, setCollapsed] = useState(false);
    const [focus, setFocusState] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);

    useEffect(() => {
        try {
            setCollapsed(localStorage.getItem(SIDEBAR_KEY) === 'collapsed');
            setFocusState(localStorage.getItem(FOCUS_KEY) === 'on');
        } catch { /* private mode: defaults are fine */ }
    }, []);

    const toggleCollapsed = () => {
        setCollapsed(c => {
            try { localStorage.setItem(SIDEBAR_KEY, !c ? 'collapsed' : 'open'); } catch { /* ignore */ }
            return !c;
        });
    };

    const setFocus = useCallback((v: boolean) => {
        setFocusState(v);
        try { localStorage.setItem(FOCUS_KEY, v ? 'on' : 'off'); } catch { /* ignore */ }
    }, []);

    /* Focus only means something on an editor. Leaving one for a list drops back to the
     * normal layout instead of showing a list squeezed into the narrow column. */
    const isEditor = /^\/admin\/(consoles|fabricators)\/[^/]+/.test(pathname) && !pathname.startsWith('/admin/preview');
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

    if (focusOn) {
        return (
            <FocusContext.Provider value={{ focus: true, setFocus }}>
                <div data-page="home" className="fixed inset-0 z-[60] overflow-y-auto bg-surface-page text-fg" data-admin-focus>
                    <div className="mx-auto w-full max-w-[720px] px-4 sm:px-6 pt-4">
                        {children}
                    </div>
                </div>
            </FocusContext.Provider>
        );
    }

    return (
        <FocusContext.Provider value={{ focus: false, setFocus }}>
            <div data-page="home" className="flex flex-1 w-full bg-surface-page text-fg">
                <aside
                    className={`hidden md:flex flex-col shrink-0 border-r border-line sticky top-0 self-start h-[calc(100vh-65px)] transition-[width] duration-150 ${collapsed ? 'w-[60px]' : 'w-[220px]'}`}
                    aria-label="Admin"
                >
                    <div className={`flex items-center h-14 ${collapsed ? 'justify-center' : 'justify-between pl-5 pr-3'}`}>
                        {!collapsed && <Link href="/admin" className="font-pixel text-[10px] text-page-2 whitespace-nowrap">Admin</Link>}
                        <button
                            type="button"
                            onClick={toggleCollapsed}
                            className="w-9 h-9 border border-line text-fg-secondary hover:text-fg hover:border-fg-muted font-mono text-ds-label"
                            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        >
                            {collapsed ? '»' : '«'}
                        </button>
                    </div>
                    <nav className="flex flex-col">
                        {ADMIN_MAIN.map(item => <NavLink key={item.href} item={item} collapsed={collapsed} active={isActive(item)} />)}
                        <button
                            type="button"
                            onClick={() => (collapsed ? toggleCollapsed() : setMoreOpen(o => !o))}
                            aria-expanded={moreOpen || moreActive}
                            className={`flex items-center gap-3 h-10 border-l-2 border-transparent text-fg-secondary hover:text-fg hover:bg-surface-raised ${collapsed ? 'justify-center' : 'px-5'}`}
                            title={collapsed ? 'More' : undefined}
                        >
                            <span className="w-4 text-center font-mono text-ds-label" aria-hidden="true">…</span>
                            {!collapsed && <span className="text-ds-label font-normal">More</span>}
                            {!collapsed && <span className="ml-auto text-fg-muted text-ds-caption">{moreOpen || moreActive ? '▾' : '▸'}</span>}
                        </button>
                        {!collapsed && (moreOpen || moreActive) && (
                            <div className="pl-4">
                                {ADMIN_MORE.map(item => <NavLink key={item.href} item={item} collapsed={false} active={isActive(item)} />)}
                            </div>
                        )}
                    </nav>
                    <div className="mt-auto border-t border-line">
                        <NavLink item={{ href: '/', label: 'View site', icon: '↗' }} collapsed={collapsed} active={false} />
                    </div>
                </aside>

                <div className="flex-1 min-w-0">
                    {/* Phones get a plain row of links instead of the sidebar. */}
                    <nav className="md:hidden flex gap-1 overflow-x-auto border-b border-line px-3 py-2" aria-label="Admin">
                        {[...ADMIN_MAIN, ...ADMIN_MORE].filter(i => !i.soon).map(item => (
                            <Link key={item.href} href={item.href}
                                className={`shrink-0 px-3 h-9 flex items-center text-ds-label border ${isActive(item) ? 'border-page text-fg' : 'border-line text-fg-secondary'}`}>
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                    {children}
                </div>
            </div>
        </FocusContext.Provider>
    );
}
