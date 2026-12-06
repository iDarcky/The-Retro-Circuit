/**
 * Every screen the admin can reach, as the sidebar lists them.
 *
 * Main items are the daily jobs (consoles, brands, reports, buy links). Everything used
 * now and then sits under "More" so the sidebar stays short. One definition, read by the
 * sidebar and by anything else that lists the admin screens.
 */
import { BarChart3, SearchCheck, LayoutDashboard, Gamepad2, Factory, Flag, ShoppingCart, FileText, Star, Newspaper, Radio, Megaphone, Palette, Blocks, type LucideIcon } from 'lucide-react';

export type AdminNavItem = {
    href: string;
    label: string;
    /** Shown beside the label, and alone when the sidebar is collapsed. */
    icon: LucideIcon;
    /** Placeholder for a screen that does not exist yet. Rendered, not linked. */
    soon?: boolean;
    /** Prefixes that also light this item up (the editor pages under a list). */
    match?: string[];
};

export const ADMIN_MAIN: AdminNavItem[] = [
    { href: '/admin', label: 'Hub', icon: LayoutDashboard },
    { href: '/admin/consoles', label: 'Consoles', icon: Gamepad2 },
    { href: '/admin/fabricators', label: 'Brands', icon: Factory },
    { href: '/admin/reports', label: 'Reports', icon: Flag },
    { href: '/admin/revenue', label: 'Buy clicks', icon: ShoppingCart },
    { href: '/admin/report', label: 'Console report', icon: BarChart3 },
    { href: '/admin/insights', label: 'What people look for', icon: SearchCheck },
    { href: '/admin/articles', label: 'Articles', icon: FileText, match: ['/admin/preview/articles'] },
];

export const ADMIN_MORE: AdminNavItem[] = [
    { href: '/admin/reviews', label: 'Reviews', icon: Star },
    { href: '/admin/news', label: 'News', icon: Newspaper },
    { href: '/admin/signals', label: 'Signals', icon: Radio },
    { href: '/admin/broadcast', label: 'Broadcast', icon: Megaphone },
    { href: '/admin/kit', label: 'Parts kit', icon: Blocks },
    { href: '/design', label: 'Design system', icon: Palette },
];
