'use client';

/* "Share your results": draws the results image in the browser (lib/share/finder-card),
 * shows it, then hands it to the phone's share sheet or downloads it, and can copy the
 * results link. */

import { useEffect, useRef, useState } from 'react';
import { Check, Download, Link2, Share2, X } from 'lucide-react';
import { renderFinderCard, type FinderCardData } from '../../lib/share/finder-card';
import { toBlob, shareImage, downloadBlob } from '../../lib/share/canvas';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500';
const secondary = `inline-flex items-center justify-center gap-2 border border-fg-muted text-fg font-mono text-ds-label px-5 py-3 hover:bg-fg hover:text-surface-page transition-colors ${focus}`;

export default function FinderShare({ data, url }: { data: FinderCardData; url: string }) {
    const [open, setOpen] = useState(false);
    const [img, setImg] = useState<{ blob: Blob; src: string } | null>(null);
    const [status, setStatus] = useState<string | null>(null);
    const [canShareFiles, setCanShareFiles] = useState(false);
    const dialog = useRef<HTMLDivElement>(null);

    const start = async () => {
        setOpen(true);
        setStatus(null);
        if (img) return;
        const canvas = await renderFinderCard(data, 1);
        const blob = await toBlob(canvas);
        if (!blob) { setStatus('Could not make the image on this browser.'); return; }
        const file = new File([blob], 'my-handheld-matches.png', { type: 'image/png' });
        setCanShareFiles(!!navigator.canShare?.({ files: [file] }));
        setImg({ blob, src: URL.createObjectURL(blob) });
    };

    useEffect(() => () => { if (img) URL.revokeObjectURL(img.src); }, [img]);
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        window.addEventListener('keydown', onKey);
        dialog.current?.focus();
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    const share = async () => {
        if (!img) return;
        const r = await shareImage(img.blob, 'my-handheld-matches.png', { title: 'My handheld matches', text: 'Bit found my handheld. Find yours:', url });
        setStatus(r === 'downloaded' ? 'Saved to your downloads.' : r === 'shared' ? 'Shared.' : null);
    };
    const copy = async () => {
        try { await navigator.clipboard.writeText(url); setStatus('Link copied.'); } catch { setStatus(url); }
    };

    return (
        <>
            <button type="button" onClick={start} className={secondary}>
                <Share2 size={14} /> Share your results
            </button>

            {open && (
                <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
                    <div
                        ref={dialog}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Share your results"
                        tabIndex={-1}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-surface-card border border-line w-full max-w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 outline-none"
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="font-pixel text-ds-caption text-fg">Share your results</h2>
                            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className={`p-2 -mr-2 text-fg-muted hover:text-fg ${focus}`}><X size={18} /></button>
                        </div>
                        <div className="mt-4 aspect-[4/5] bg-surface-page border border-line flex items-center justify-center">
                            {img
                                // eslint-disable-next-line @next/next/no-img-element
                                ? <img src={img.src} alt="Your three handhelds and your answers" className="w-full h-full object-contain" />
                                : <span className="font-mono text-ds-caption text-fg-muted motion-safe:animate-pulse">Drawing your card...</span>}
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2">
                            {canShareFiles ? (
                                <button type="button" disabled={!img} onClick={share} className={`inline-flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label px-5 py-3 transition-colors disabled:opacity-50 ${focus}`}>
                                    <Share2 size={14} /> Share image
                                </button>
                            ) : (
                                <button type="button" disabled={!img} onClick={() => { if (img) { downloadBlob(img.blob, 'my-handheld-matches.png'); setStatus('Saved to your downloads.'); } }} className={`inline-flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label px-5 py-3 transition-colors disabled:opacity-50 ${focus}`}>
                                    <Download size={14} /> Save image
                                </button>
                            )}
                            <button type="button" onClick={copy} className={secondary}>
                                {status === 'Link copied.' ? <Check size={14} /> : <Link2 size={14} />} Copy link
                            </button>
                        </div>
                        <p className="mt-3 min-h-[1.25rem] font-mono text-ds-caption text-fg-secondary break-all" aria-live="polite">{status}</p>
                    </div>
                </div>
            )}
        </>
    );
}
