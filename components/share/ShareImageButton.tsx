'use client';

/* The Share button on console and VS pages: draws the page's share image in the browser
 * (lib/share/*-card), shows it, then hands it to the phone's share sheet or downloads it,
 * and can still copy the link. Same dialog as the Finder's "Share your results". */

import { useEffect, useRef, useState } from 'react';
import { Check, Download, Link2, Share2, X } from 'lucide-react';
import { toBlob, shareImage, downloadBlob } from '../../lib/share/canvas';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500';
const secondary = `inline-flex items-center justify-center gap-2 border border-fg-muted text-fg font-mono text-ds-label px-5 py-3 hover:bg-fg hover:text-surface-page transition-colors ${focus}`;
const primary = `inline-flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label px-5 py-3 transition-colors disabled:opacity-50 ${focus}`;

interface Props {
    /** Draws the card. Called when the dialog opens, and again if `drawKey` changed. */
    draw: () => Promise<HTMLCanvasElement>;
    /** Anything that changes the card (e.g. the chosen configuration). */
    drawKey: string;
    filename: string;
    title: string;
    shareText: string;
    alt: string;
    /** The trigger's look; the page passes its existing Share link style. */
    className?: string;
}

export default function ShareImageButton({ draw, drawKey, filename, title, shareText, alt, className }: Props) {
    const [open, setOpen] = useState(false);
    const [img, setImg] = useState<{ blob: Blob; src: string; key: string } | null>(null);
    const [status, setStatus] = useState<string | null>(null);
    const [canShareFiles, setCanShareFiles] = useState(false);
    const dialog = useRef<HTMLDivElement>(null);
    const url = () => window.location.href;

    const start = async () => {
        setOpen(true);
        setStatus(null);
        if (img?.key === drawKey) return;
        setImg(null);
        try {
            const blob = await toBlob(await draw());
            if (!blob) throw new Error('no blob');
            const file = new File([blob], filename, { type: 'image/png' });
            setCanShareFiles(!!navigator.canShare?.({ files: [file] }));
            setImg({ blob, src: URL.createObjectURL(blob), key: drawKey });
        } catch {
            setStatus('Could not make the image on this browser. You can still copy the link.');
        }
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
        const r = await shareImage(img.blob, filename, { title, text: shareText, url: url() });
        setStatus(r === 'downloaded' ? 'Saved to your downloads.' : r === 'shared' ? 'Shared.' : null);
    };
    const copy = async () => {
        try { await navigator.clipboard.writeText(url()); setStatus('Link copied.'); } catch { setStatus(url()); }
    };

    return (
        <>
            <button type="button" onClick={start} className={className}>
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />Share
            </button>

            {open && (
                <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
                    <div
                        ref={dialog}
                        role="dialog"
                        aria-modal="true"
                        aria-label={title}
                        tabIndex={-1}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-surface-card border border-line w-full max-w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 outline-none text-left"
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="font-pixel text-ds-caption text-fg">{title}</h2>
                            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className={`p-2 -mr-2 text-fg-muted hover:text-fg ${focus}`}><X size={18} /></button>
                        </div>
                        <div className="mt-4 aspect-[4/5] bg-surface-page border border-line flex items-center justify-center">
                            {img
                                // eslint-disable-next-line @next/next/no-img-element
                                ? <img src={img.src} alt={alt} className="w-full h-full object-contain" />
                                : !status && <span className="font-mono text-ds-caption text-fg-muted motion-safe:animate-pulse">Drawing your card...</span>}
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2">
                            {canShareFiles ? (
                                <button type="button" disabled={!img} onClick={share} className={primary}>
                                    <Share2 size={14} /> Share image
                                </button>
                            ) : (
                                <button type="button" disabled={!img} onClick={() => { if (img) { downloadBlob(img.blob, filename); setStatus('Saved to your downloads.'); } }} className={primary}>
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
