'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { rememberPage } from '@/lib/analytics/previous-page';

/** Remembers the last page on this site, so the awards counting can say where people came from. */
export default function PageMemory() {
    const pathname = usePathname();
    useEffect(() => {
        if (pathname) rememberPage(pathname);
    }, [pathname]);
    return null;
}
