/**
 * Every screen the admin can reach, as the sidebar lists them.
 *
 * Main items are the daily jobs (consoles, brands, reports, buy links). Everything used
 * now and then sits under "More" so the sidebar stays short. One definition, read by the
 * sidebar and by anything else that lists the admin screens.
 */
export type AdminNavItem = {
    href: string;
    label: string;
    /** Single character shown when the sidebar is collapsed to icons. */
    icon: string;
    /** Placeholder for a screen that does not exist yet. Rendered, not linked. */
    soon?: boolean;
    /** Prefixes that also light this item up (the editor pages under a list). */
    match?: string[];
};

export const ADMIN_MAIN: AdminNavItem[] = [
    { href: '/admin', label: 'Hub', icon: '⌂' },
    { href: '/admin/consoles', label: 'Consoles', icon: '▣' },
    { href: '/admin/fabricators', label: 'Brands', icon: '◆' },
    { href: '/admin/reports', label: 'Reports', icon: '!' },
    { href: '/admin/revenue', label: 'Buy links', icon: '$' },
    { href: '/admin/articles', label: 'Articles', icon: '¶', soon: true },
];

export const ADMIN_MORE: AdminNavItem[] = [
    { href: '/admin/reviews', label: 'Reviews', icon: '★' },
    { href: '/admin/news', label: 'News', icon: 'N' },
    { href: '/admin/signals', label: 'Signals', icon: '~' },
    { href: '/admin/broadcast', label: 'Broadcast', icon: '@' },
    { href: '/design', label: 'Design system', icon: '◐' },
];
