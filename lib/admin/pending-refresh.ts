/* Counts admin saves on published consoles that the "Refresh site" button hasn't pushed
 * out yet (lists, Best, VS, search). Kept per browser in localStorage, so it survives a
 * reload and is shared between admin tabs. */

const KEY = 'admin-unrefreshed-edits';
const EVENT = 'admin-unrefreshed-change';

export function getPendingRefresh(): number {
    try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; }
}

function write(n: number) {
    try { localStorage.setItem(KEY, String(n)); } catch { /* private mode */ }
    window.dispatchEvent(new Event(EVENT));
}

export function bumpPendingRefresh() { write(getPendingRefresh() + 1); }
export function clearPendingRefresh() { write(0); }

/** Calls back on changes from this tab (custom event) and other tabs (storage event). */
export function onPendingRefreshChange(cb: () => void): () => void {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) cb(); };
    window.addEventListener(EVENT, cb);
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', onStorage); };
}
