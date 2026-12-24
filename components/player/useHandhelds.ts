'use client';

import { useEffect, useState } from 'react';
import type { Handheld } from '../../lib/players/types';

let loading: Promise<Handheld[]> | null = null;
const load = () => (loading ??= fetch('/handhelds.json')
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .catch((e) => { loading = null; throw e; }));

/** The whole catalogue for the shelf and the pickers; `null` while it loads. */
export function useHandhelds(given?: Handheld[]): { list: Handheld[] | null; failed: boolean } {
    const [list, setList] = useState<Handheld[] | null>(given ?? null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        if (given) return;
        let on = true;
        load().then((l) => { if (on) setList(l); }, () => { if (on) setFailed(true); });
        return () => { on = false; };
    }, [given]);
    return { list, failed };
}
