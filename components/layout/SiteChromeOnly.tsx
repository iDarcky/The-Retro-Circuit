'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/** True on admin screens, which take over the whole window. The admin's console preview
 *  is the exception: it shows the page as visitors will see it, site chrome included. */
export function isAdminTakeover(pathname: string | null | undefined): boolean {
    const p = pathname ?? '';
    return (p === '/admin' || p.startsWith('/admin/')) && !p.startsWith('/admin/preview');
}

/** Renders its children everywhere except on the full-screen admin. */
export default function SiteChromeOnly({ children }: { children: ReactNode }) {
    return isAdminTakeover(usePathname()) ? null : <>{children}</>;
}
