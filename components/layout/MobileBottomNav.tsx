'use client';

import { usePathname } from 'next/navigation';
import Link from '../ui/HoverPrefetchLink';
import { IconHome, IconChip, IconDatabase, IconVS } from '../ui/Icons';

/* Phone tab bar, on the design system: flat, full width, square, no glow. The current
 * section gets a line on top in its page colour, the same signal as the header. */
const MobileBottomNav = () => {
    const pathname = usePathname();

    const navItems = [
        { label: 'Home', icon: IconHome, path: '/', exact: true, page: 'home' },
        { label: 'Consoles', icon: IconDatabase, path: '/consoles', page: 'vault' },
        { label: 'Brands', icon: IconChip, path: '/fabricators', page: 'fabricators' },
        { label: 'VS Mode', icon: IconVS, path: '/arena', page: 'vs' },
    ];

    return (
        <nav
            aria-label="Sections"
            className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface-page border-t border-line pb-[env(safe-area-inset-bottom)]"
        >
            <ul className="grid grid-cols-4">
                {navItems.map((item) => {
                    const active = item.exact ? pathname === item.path : pathname.startsWith(item.path);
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
                                <item.icon className="w-5 h-5" />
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
