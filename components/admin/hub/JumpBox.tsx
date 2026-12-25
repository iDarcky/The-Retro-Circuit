'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import Link from '../shell/AdminLink';
import { adminInputClass } from '../shell/ui';

export type JumpItem = { kind: 'console' | 'brand'; name: string; slug: string; note: string };

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '');
const hrefOf = (j: JumpItem) => (j.kind === 'console' ? `/admin/consoles/${j.slug}` : `/admin/fabricators/${j.slug}`);

/** Jump to any console or brand. ⌘K or Ctrl+K puts the cursor in it. */
export default function JumpBox({ items }: { items: JumpItem[] }) {
    const router = useRouter();
    const [q, setQ] = useState('');
    const [active, setActive] = useState(0);
    const input = useRef<HTMLInputElement>(null);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
    const results = useMemo(() => {
        const s = squash(q);
        return s ? items.filter(j => squash(j.name).includes(s) || j.slug.includes(s)).slice(0, 8) : [];
    }, [q, items]);

    return (
        <div className="relative w-full sm:w-80">
            <label htmlFor="hub-jump" className="sr-only">Jump to a console or brand</label>
            <Search size={16} strokeWidth={1.5} className="absolute left-3 top-3 text-fg-muted pointer-events-none" aria-hidden="true" />
            <input id="hub-jump" ref={input} value={q} autoComplete="off" placeholder="Jump to a console or brand (⌘K)"
                onChange={e => { setQ(e.target.value); setActive(0); }}
                onKeyDown={e => {
                    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)); }
                    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
                    if (e.key === 'Enter' && results[active]) router.push(hrefOf(results[active]));
                    if (e.key === 'Escape') setQ('');
                }}
                className={`${adminInputClass} h-10 pl-9`} />
            {results.length > 0 && (
                <ul className="absolute z-30 left-0 right-0 top-full border border-line-strong border-t-0 bg-surface-raised" role="listbox" aria-label="Matches">
                    {results.map((r, i) => (
                        <li key={r.kind + r.slug} role="option" aria-selected={i === active}>
                            <Link href={hrefOf(r)} className={`flex items-center gap-3 px-3 h-10 text-ds-label font-normal ${i === active ? 'bg-surface-card text-fg' : 'text-fg-secondary'} hover:bg-surface-card hover:text-fg`}>
                                <span className="truncate">{r.name}</span>
                                <span className="ml-auto text-ds-caption text-fg-muted">{r.note}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
