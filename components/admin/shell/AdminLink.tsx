import NextLink from 'next/link';
import type { ComponentProps } from 'react';

/**
 * next/link with prefetching off, for every link in the admin.
 *
 * Admin pages are dynamic, and each prefetch runs the proxy (a Supabase login and role
 * check) plus a server render. The console list alone shows hundreds of links, so simply
 * scrolling it fired hundreds of those, all billed as Fluid CPU (372 login checks in one
 * hour of editing on 2026-12-08). A page now loads when it is clicked.
 */
export default function AdminLink(props: ComponentProps<typeof NextLink>) {
    return <NextLink prefetch={false} {...props} />;
}
