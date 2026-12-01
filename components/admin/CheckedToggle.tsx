'use client';

import { useState, useTransition } from 'react';
import { setChecked, type CheckedKind } from '../../app/actions/checked';

/** The admin "checked by hand" box for a console or a brand. Internal only. */
export default function CheckedToggle({ kind, id, checkedAt, compact = false }: { kind: CheckedKind; id: string; checkedAt?: string | null; compact?: boolean }) {
    const [at, setAt] = useState<string | null>(checkedAt ?? null);
    const [error, setError] = useState<string | null>(null);
    const [pending, start] = useTransition();

    const toggle = () => {
        const next = !at;
        setError(null);
        start(async () => {
            const res = await setChecked(kind, id, next);
            if (res.ok) setAt(res.checked_at);
            else setError(res.message || 'Could not save.');
        });
    };

    const date = at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

    return (
        <label
            className={`inline-flex items-center gap-2 font-mono ${compact ? 'text-[10px]' : 'text-xs'} cursor-pointer select-none border px-2 py-1 transition-colors ${
                at ? 'border-secondary/50 text-secondary bg-secondary/5' : 'border-gray-700 text-gray-400 hover:text-white'
            } ${pending ? 'opacity-60' : ''}`}
            title={at ? `Checked by hand on ${date}` : 'Tick once you have checked this data yourself'}
            onClick={(e) => e.stopPropagation()}
        >
            <input type="checkbox" checked={Boolean(at)} onChange={toggle} disabled={pending} className="w-3.5 h-3.5 accent-white cursor-pointer" />
            {at ? `Checked by hand · ${date}` : 'Checked by hand'}
            {error && <span className="text-red-500">{error}</span>}
        </label>
    );
}
