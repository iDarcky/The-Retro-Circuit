'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/** True on admin screens, which take over the whole window. The admin's console preview
 *  is the exception: it shows the page as visitors will see it, site chrome included. */
export function isAdminTakeover(pathname: string | null | undefined): boolean {
    const p = pathname ?? '';
    return (p === '/admin' || p.startsWith('/admin/')) && !p.startsWith('/admin/preview');
}

/** True on the yearly awards pages (/awards/2026 ...), which run full screen with only
 *  the logo for navigation. */
export function isAwardsTakeover(pathname: string | null | undefined): boolean {
    const p = pathname ?? '';
    return p === '/awards' || p.startsWith('/awards/');
}

/** Renders its children everywhere except on the full-screen admin and awards pages. */
export default function SiteChromeOnly({ children }: { children: ReactNode }) {
    const p = usePathname();
    return isAdminTakeover(p) || isAwardsTakeover(p) ? null : <>{children}</>;
}
