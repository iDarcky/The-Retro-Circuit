'use client';

import { useEffect, useState } from 'react';
import Link from './shell/AdminLink';
import { retroAuth } from '../../lib/auth';

/** "Edit" on a public page, for the signed-in owner only. The page passes its own link style. */
export default function AdminEditTrigger({ href, className = '' }: { href: string; className?: string }) {
    const [isAdmin, setIsAdmin] = useState(false);
    useEffect(() => { retroAuth.isAdmin().then(setIsAdmin); }, []);
    return isAdmin ? <Link href={href} className={className}>Edit</Link> : null;
}
