'use client';

import { useState, useTransition } from 'react';
import { tagAliExpressLinks } from '../../app/actions/commerce';
import { outlineBtn } from './shell/ui';

/** One-click sweep: converts every plain AliExpress link into our tracked link. */
export default function TagAliExpressButton({ untagged, ready }: { untagged: number; ready: boolean }) {
    const [pending, start] = useTransition();
    const [msg, setMsg] = useState<string | null>(null);
    const [left, setLeft] = useState(untagged);

    if (left === 0 && !msg) return null;

    return (
        <div className="mb-6 flex flex-wrap items-center gap-3 border border-line bg-surface-card p-4">
            <p className="text-ds-label font-normal text-fg-secondary">
                {ready
                    ? `${left} AliExpress link${left === 1 ? '' : 's'} not tagged yet, so they earn nothing.`
                    : `${left} AliExpress link${left === 1 ? '' : 's'} not tagged. The AliExpress API isn't set up yet.`}
            </p>
            {ready && left > 0 && (
                <button
                    type="button"
                    className={outlineBtn}
                    disabled={pending}
                    onClick={() => start(async () => {
                        const r = await tagAliExpressLinks();
                        setMsg(r.message);
                        if (r.success && typeof r.skipped === 'number') setLeft(r.skipped);
                    })}
                >
                    {pending ? 'Tagging…' : 'Tag AliExpress links'}
                </button>
            )}
            {msg && <p className="w-full text-ds-caption text-fg-muted">{msg}</p>}
        </div>
    );
}
