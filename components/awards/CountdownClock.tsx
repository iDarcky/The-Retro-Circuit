'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { buttonClass } from '../ds';

/* The countdown to an awards edition opening, ticking once a second.
 *
 * The server can't know the time a cached page is read, so it draws "--" and the browser fills
 * the numbers in. At zero it asks the site to open the awards (app/awards/2026/open) and reloads.
 * The server has the last word on the time: if this computer's clock runs fast, the server says
 * how long is really left and the countdown carries on. A reload can still land on the cached
 * countdown for a moment while the page rebuilds, so it tries a few times, a little later each
 * time; after that the button opens it by hand. */

const tick = (cb: () => void) => {
    const t = setInterval(cb, 1000);
    return () => clearInterval(t);
};
const nowSeconds = () => Math.floor(Date.now() / 1000);
const noop = () => () => {};

const UNITS = [
    { label: 'days', one: 'day', ms: 86_400_000 },
    { label: 'hours', one: 'hour', ms: 3_600_000 },
    { label: 'minutes', one: 'minute', ms: 60_000 },
    { label: 'seconds', one: 'second', ms: 1000 },
] as const;

function split(left: number): number[] {
    let rest = left;
    return UNITS.map((u) => {
        const n = Math.floor(rest / u.ms);
        rest -= n * u.ms;
        return n;
    });
}

const TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const DAY_TIME = new Intl.DateTimeFormat('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' });

export function CountdownClock({ opensAt, year, zone }: { opensAt: string; year: number; zone: string }) {
    const target = Date.parse(opensAt);
    // Seconds since 1970 in the browser; null while rendering on the server and hydrating.
    const now = useSyncExternalStore(tick, nowSeconds, () => null);
    const mounted = useSyncExternalStore(noop, () => true, () => false);
    // How far this computer's clock is off, once the server has said so.
    const [skew, setSkew] = useState(0);

    const left = now === null ? null : Math.max(0, target - now * 1000 - skew);
    const done = left === 0;

    useEffect(() => {
        if (!done) return;
        const key = `awards-${year}-opening`;
        const tries = Number(sessionStorage.getItem(key) ?? 0);
        if (tries >= 4) return;
        const timer = setTimeout(async () => {
            // Only the first try asks the site to open; later ones just give the rebuild time.
            if (tries === 0) {
                try {
                    const res = await fetch(`/awards/${year}/open`, { method: 'POST', cache: 'no-store' });
                    const body: { open?: boolean; wait?: number } = await res.json();
                    if (!body.open && typeof body.wait === 'number' && body.wait > 0) {
                        setSkew(target - Date.now() - body.wait);
                        return;
                    }
                } catch {
                    // Offline or the server didn't answer: reload anyway, the page decides.
                }
            }
            sessionStorage.setItem(key, String(tries + 1));
            window.location.reload();
        }, tries * 2000);
        return () => clearTimeout(timer);
    }, [done, target, year]);

    // The opening time in the visitor's own time zone, when that isn't the site's.
    const own = mounted && Intl.DateTimeFormat().resolvedOptions().timeZone !== zone
        ? (sameDay(target, zone) ? TIME : DAY_TIME).format(target)
        : null;

    if (done) {
        return (
            <div className="mt-8 md:mt-10">
                <p className="m-0 font-mono text-ds-label text-page">It&apos;s time</p>
                <p className="m-0 mt-2 text-[clamp(22px,2.6vw,32px)] font-bold tracking-[-0.02em]">Opening the envelope…</p>
                <button type="button" onClick={() => window.location.reload()} className={`mt-5 ${buttonClass('main')}`}>
                    Open the awards
                </button>
            </div>
        );
    }

    const parts = left === null ? null : split(left);
    return (
        <div className="mt-6 md:mt-10">
            <p className="m-0 font-mono text-ds-label text-page">Opens in</p>
            <div role="timer" className="mt-3 flex pl-px pt-px">
                {UNITS.map((u, i) => (
                    <div key={u.label} className="-ml-px -mt-px flex-1 sm:flex-none sm:w-[112px] md:w-[124px] bg-surface-card border border-line px-3 py-2.5 md:px-5 md:py-4">
                        <span className="block font-black tracking-[-0.04em] leading-none tabular-nums text-[clamp(30px,4vw,52px)]">
                            {parts ? String(parts[i]).padStart(2, '0') : '--'}
                        </span>
                        <span className="block mt-2 font-mono text-ds-caption text-fg-secondary">
                            {parts && parts[i] === 1 ? u.one : u.label}
                        </span>
                    </div>
                ))}
            </div>
            {parts && (
                <p className="sr-only">
                    {UNITS.map((u, i) => `${parts[i]} ${parts[i] === 1 ? u.one : u.label}`).join(', ')} to go.
                </p>
            )}
            {own && <p className="m-0 mt-3 font-mono text-ds-caption text-fg-muted">That&apos;s {own} where you are.</p>}
        </div>
    );
}

/** Whether the opening falls on the same calendar day here as in the site's time zone. */
function sameDay(at: number, zone: string): boolean {
    const there = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
    const here = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
    return there === here;
}
