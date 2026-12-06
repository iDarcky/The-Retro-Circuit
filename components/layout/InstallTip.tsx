'use client';

/* "Add to home screen" tip for phones.
 *
 * Browsers never offered to install the site, so this small box does the asking:
 * - phones only (narrow screen + touch), never when already opened from the home screen;
 * - from the second visit on, a few seconds after the page loads, so first-time visitors
 *   read the page undisturbed;
 * - closing it hides it for 60 days; adding the site hides it for good.
 * On Chrome/Android the browser's own install dialog is used (beforeinstallprompt). Where
 * that does not exist (iPhone Safari, some Android browsers) it shows the two taps to do.
 * Add ?install-tip=1 to any URL to show it straight away, for testing. */

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Share, X } from 'lucide-react';
import { Button } from '../ds';

type InstallPromptEvent = Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const VISITS = 'install-tip:visits';
const HIDDEN_UNTIL = 'install-tip:hidden-until';
const SESSION = 'install-tip:session';
const HIDE_DAYS = 60;
const DELAY_MS = 6000;

type Mode = 'prompt' | 'ios' | 'other';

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
        if (!forced && (isStandalone() || !isPhone())) return;

        let visits = 0;
        try {
            visits = Number(localStorage.getItem(VISITS) || 0);
            if (!sessionStorage.getItem(SESSION)) {
                sessionStorage.setItem(SESSION, '1');
                visits += 1;
                localStorage.setItem(VISITS, String(visits));
            }
            const hiddenUntil = Number(localStorage.getItem(HIDDEN_UNTIL) || 0);
            if (!forced && (visits < 2 || Date.now() < hiddenUntil)) return;
        } catch {
            if (!forced) return; // storage blocked: we could not remember a close, so stay quiet
        }

        const t = window.setTimeout(() => setMode(isIos() ? 'ios' : 'other'), forced ? 0 : DELAY_MS);
        return () => window.clearTimeout(t);
    }, []);

    // Not on the Finder, where the bottom of the screen holds the quiz controls.
    if (!mode || pathname?.startsWith('/finder')) return null;

    const shown: Mode = prompt ? 'prompt' : mode;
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
            className="md:hidden fixed left-4 right-4 bottom-24 z-40 bg-surface-raised border border-line-strong p-4"
        >
            <div className="flex items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/icon-192.png" alt="" width={40} height={40} className="w-10 h-10 shrink-0 border border-line" />
                <div className="min-w-0 flex-1">
                    <p className="font-sans text-ds-body text-fg">Keep The Retro Circuit on your home screen</p>
                    <p className="mt-1 font-sans text-ds-caption text-fg-secondary">
                        {shown === 'prompt' && 'Opens like an app, one tap from your phone’s home screen.'}
                        {shown === 'ios' && (
                            <>Tap <Share size={13} className="inline -mt-0.5" aria-label="Share" /> Share, then <span className="text-fg">Add to Home Screen</span>.</>
                        )}
                        {shown === 'other' && (
                            <>Open your browser menu, then tap <span className="text-fg">Add to Home screen</span>.</>
                        )}
                    </p>
                    {shown === 'prompt' && (
                        <div className="mt-3 flex gap-2">
                            <Button onClick={install}>Add to home screen</Button>
                            <Button kind="outline" onClick={close}>Not now</Button>
                        </div>
                    )}
                </div>
                <button
                    type="button"
                    onClick={close}
                    aria-label="Close"
                    className="p-2 -m-2 text-fg-muted hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500"
                >
                    <X size={16} />
                </button>
            </div>
        </div>
    );
}
