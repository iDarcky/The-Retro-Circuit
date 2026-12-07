'use client';

/* "Add to home screen" bar for phones.
 *
 * A slim one-row bar above the bottom nav (owner, 2026-12-06: the first box was too big):
 * - phones only (narrow screen + touch), never when already opened from the home screen;
 * - shows on the first visit, a few seconds after the page loads;
 * - closing it hides it for 30 days; adding the site hides it for good.
 * On Chrome/Android the Add button opens the browser's own install dialog
 * (beforeinstallprompt). iPhone Safari has no such dialog, so the bar names the two taps.
 * Add ?install-tip=1 to any URL to show it straight away, for testing. */

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Share, X } from 'lucide-react';

type InstallPromptEvent = Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const HIDDEN_UNTIL = 'install-tip:hidden-until';
const HIDE_DAYS = 30;
const DELAY_MS = 4000;
const COLORS = ['bg-violet-500', 'bg-cyan-400', 'bg-red-500', 'bg-orange-400'];

type Mode = 'ios' | 'other';

function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches
        || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function isPhone() {
    return window.matchMedia('(max-width: 767px) and (pointer: coarse)').matches;
}

function isIos() {
    const ua = navigator.userAgent;
    return /iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function hideFor(days: number) {
    try { localStorage.setItem(HIDDEN_UNTIL, String(Date.now() + days * 86_400_000)); } catch { /* ignore */ }
}

export default function InstallTip() {
    const pathname = usePathname();
    const [mode, setMode] = useState<Mode | null>(null);
    const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
    const [forced, setForced] = useState(false);

    // Keep the browser's install event for the Add button, whenever it arrives.
    useEffect(() => {
        const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPromptEvent); };
        const onInstalled = () => { hideFor(36500); setMode(null); };
        window.addEventListener('beforeinstallprompt', onPrompt);
        window.addEventListener('appinstalled', onInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', onPrompt);
            window.removeEventListener('appinstalled', onInstalled);
        };
    }, []);

    // Decide once per page load whether to show it.
    useEffect(() => {
        const forced = new URLSearchParams(window.location.search).get('install-tip') === '1';
        if (!forced) {
            if (isStandalone() || !isPhone()) return;
            try {
                if (Date.now() < Number(localStorage.getItem(HIDDEN_UNTIL) || 0)) return;
            } catch {
                return; // storage blocked: a close could not be remembered, so stay quiet
            }
        }
        const t = window.setTimeout(() => { setForced(forced); setMode(isIos() ? 'ios' : 'other'); }, forced ? 0 : DELAY_MS);
        return () => window.clearTimeout(t);
    }, []);

    // Not on the Finder, where the bottom of the screen holds the quiz controls.
    if (!mode || pathname?.startsWith('/finder')) return null;
    // Android without the browser's dialog (yet): nothing useful to offer in one tap.
    // (A forced test view falls back to the iPhone wording.)
    const shown: Mode = mode === 'other' && !prompt ? 'ios' : mode;
    if (mode === 'other' && !prompt && !forced) return null;

    const close = () => { hideFor(HIDE_DAYS); setMode(null); };
    const install = async () => {
        if (!prompt) return;
        await prompt.prompt();
        const { outcome } = await prompt.userChoice;
        setPrompt(null);
        hideFor(outcome === 'accepted' ? 36500 : HIDE_DAYS);
        setMode(null);
    };

    return (
        <div
            role="dialog"
            aria-label="Add The Retro Circuit to your home screen"
            className="md:hidden fixed left-4 right-4 bottom-[92px] z-40 flex items-stretch bg-surface-raised border border-line-strong"
        >
            <span aria-hidden className="flex flex-col shrink-0 w-1">
                {COLORS.map((c) => <span key={c} className={`flex-1 ${c}`} />)}
            </span>
            <div className="flex-1 min-w-0 flex items-center gap-3 pl-3 pr-1 py-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/icon-192.png" alt="" width={32} height={32} className="w-8 h-8 shrink-0" />
                <p className="flex-1 min-w-0 font-mono text-ds-caption text-fg-secondary leading-snug">
                    {shown === 'ios' ? (
                        <>Add to home screen: tap <Share size={12} className="inline -mt-0.5 text-fg" aria-label="Share" /> then <span className="text-fg">Add to Home Screen</span></>
                    ) : (
                        <><span className="text-fg">Retro Circuit</span> on your home screen, like an app</>
                    )}
                </p>
                {shown === 'other' && (
                    <button
                        type="button"
                        onClick={install}
                        className="shrink-0 h-8 px-3 bg-fg text-surface-page font-mono text-ds-caption hover:bg-fg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500"
                    >
                        Add
                    </button>
                )}
                <button
                    type="button"
                    onClick={close}
                    aria-label="Close"
                    className="shrink-0 p-2 text-fg-muted hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500"
                >
                    <X size={16} />
                </button>
            </div>
        </div>
    );
}
