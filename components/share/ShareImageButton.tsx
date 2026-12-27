'use client';

/* The Share button on console and VS pages: draws the page's share image in the browser
 * (lib/share/*-card), shows it, then hands it to the phone's share sheet or downloads it,
 * and can still copy the link. The Finder's results use it too. */

import { useEffect, useState } from 'react';
import { Check, Download, Link2, Share2 } from 'lucide-react';
import { toBlob, shareImage, downloadBlob } from '../../lib/share/canvas';
import Dialog from '../look/Dialog';
import { button } from '../look/styles';

interface Props {
    /** Draws the card. Called when the dialog opens, and again if `drawKey` changed. */
    draw: () => Promise<HTMLCanvasElement>;
    /** Anything that changes the card (e.g. the chosen configuration). */
    drawKey: string;
    filename: string;
    title: string;
    shareText: string;
    alt: string;
    /** The trigger's words. */
    label?: string;
    /** Title handed to the phone's share sheet, when it differs from the dialog's. */
    shareTitle?: string;
    /** The trigger's look; the page passes its existing Share link style. */
    className?: string;
    /** The address to share when it is not this page's own; null when there is none to give. */
    link?: string | null;
    /** A line under the picture. */
    note?: string;
    disabled?: boolean;
}

export default function ShareImageButton({ draw, drawKey, filename, title, shareText, alt, label = 'Share', shareTitle = title, className, link, note, disabled }: Props) {
    const [open, setOpen] = useState(false);
    const [img, setImg] = useState<{ blob: Blob; src: string; key: string } | null>(null);
    const [status, setStatus] = useState<string | null>(null);
    const [canShareFiles, setCanShareFiles] = useState(false);
    const url = () => (link ? window.location.origin + link : window.location.href);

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
            setStatus('Could not make the image on this browser. ' + (link === null ? '' : 'You can still copy the link.'));
        }
    };

    useEffect(() => () => { if (img) URL.revokeObjectURL(img.src); }, [img]);

    const share = async () => {
        if (!img) return;
        const r = await shareImage(img.blob, filename, { title: shareTitle, text: shareText, url: link === null ? undefined : url() });
        setStatus(r === 'downloaded' ? 'Saved to your downloads.' : r === 'shared' ? 'Shared.' : null);
    };
    const copy = async () => {
        try { await navigator.clipboard.writeText(url()); setStatus('Link copied.'); } catch { setStatus(url()); }
    };

    return (
        <>
            <button type="button" onClick={start} disabled={disabled} className={className}>
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />{label}
            </button>

            {open && (
                <Dialog title={title} onClose={() => setOpen(false)}>
                    <div className="mt-4 aspect-[4/5] bg-surface-card flex items-center justify-center">
                        {img
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={img.src} alt={alt} className="w-full h-full object-contain" />
                            : !status && <span className="text-fg-secondary motion-safe:animate-pulse">Drawing your card...</span>}
                    </div>
                    <div className={`mt-4 grid gap-3 ${link === null ? '' : 'grid-cols-2'}`}>
                        {canShareFiles ? (
                            <button type="button" disabled={!img} onClick={share} className={`${button.main} !px-3`}>
                                <Share2 size={18} aria-hidden="true" /> Share image
                            </button>
                        ) : (
                            <button type="button" disabled={!img} onClick={() => { if (img) { downloadBlob(img.blob, filename); setStatus('Saved to your downloads.'); } }} className={`${button.main} !px-3`}>
                                <Download size={18} aria-hidden="true" /> Save image
                            </button>
                        )}
                        {link !== null && <button type="button" onClick={copy} className={`${button.line} !px-3`}>
                            {status === 'Link copied.' ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />} Copy link
                        </button>}
                    </div>
                    {note && <p className="mt-3 text-[17px]">{note}</p>}
                    <p className="mt-3 min-h-[1.5em] text-[17px] text-fg-secondary break-words" aria-live="polite">{status}</p>
                </Dialog>
            )}
        </>
    );
}
