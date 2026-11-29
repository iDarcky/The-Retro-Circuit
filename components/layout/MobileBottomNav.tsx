'use client';

import { usePathname } from 'next/navigation';
import Link from '../ui/HoverPrefetchLink';
import { House, Gamepad2, Swords, Newspaper } from 'lucide-react';

/* Phone tab bar, on the design system: flat, full width, square, no glow. The current
 * section gets a line on top in its page colour, the same signal as the header.
 * Brands stay one tap away in the menu. */
const MobileBottomNav = () => {
    const pathname = usePathname();

    const navItems = [
        { label: 'Home', icon: House, path: '/', exact: true, page: 'home' },
        { label: 'Consoles', icon: Gamepad2, path: '/consoles', page: 'vault' },
        { label: 'VS Mode', icon: Swords, path: '/arena', page: 'vs' },
        { label: 'News', icon: Newspaper, path: '/news', page: 'news' },
    ];

    return (
        <nav
            aria-label="Sections"
            className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface-page border-t border-line pb-[env(safe-area-inset-bottom)]"
        >
            <ul className="grid grid-cols-4">
                {navItems.map((item) => {
                    const active = item.exact ? pathname === item.path
                        : pathname.startsWith(item.path) || (item.path === '/news' && pathname.startsWith('/best'));
                    return (
                        <li key={item.path} data-page={item.page}>
                            <Link
                                href={item.path}
                                aria-current={active ? 'page' : undefined}
                                className={`relative h-14 flex flex-col items-center justify-center gap-1 transition-colors ${
                                    active ? 'text-fg' : 'text-fg-muted hover:text-fg'
                                }`}
                            >
                                {active && <span className="absolute top-0 left-0 right-0 h-0.5 bg-page" aria-hidden="true" />}
                                <item.icon size={20} strokeWidth={1.5} aria-hidden="true" />
                                <span className="font-mono text-[11px] leading-none">{item.label}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
};

export default MobileBottomNav;
