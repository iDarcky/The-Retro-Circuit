'use client';

import { useState } from 'react';
import { button } from '../look/styles';

/** The phone's share sheet, or the link on the clipboard. */
export default function ShareLink({ title }: { title: string }) {
    const [done, setDone] = useState<string | null>(null);
    const share = async () => {
        const url = window.location.origin + window.location.pathname;
        if (navigator.share) {
            try { await navigator.share({ title, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
        }
        try { await navigator.clipboard.writeText(url); setDone('Link copied'); } catch { setDone(url); }
    };
    return <button type="button" onClick={share} className={button.main}><span aria-live="polite">{done ?? 'Share'}</span></button>;
}
