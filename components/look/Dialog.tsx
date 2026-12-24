'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { READ } from './styles';

/** The site's dialog box: a title, a close button, Escape and a tap outside to close.
 *  Portalled to <body>, because the page content sits in its own stacking context and the header
 *  would otherwise be drawn over it. */
export default function Dialog({ title, detail, onClose, children, width = 'max-w-[480px]' }: {
    title: string;
    detail?: string | null;
    onClose: () => void;
    children: ReactNode;
    width?: string;
}) {
    const box = useRef<HTMLDivElement>(null);
    const close = useRef(onClose);
    useEffect(() => { close.current = onClose; }, [onClose]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
        window.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        box.current?.focus();
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, []);

    return createPortal(
        <div data-look="dialog" className={`fixed inset-0 z-[100] bg-black/80 flex items-end sm:items-center justify-center sm:p-4 text-fg ${READ}`} onClick={() => close.current()}>
            <div
                ref={box}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                tabIndex={-1}
                onClick={(e) => e.stopPropagation()}
                className={`w-full ${width} max-h-[100dvh] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto bg-surface-page border-2 border-line px-5 sm:px-6 pt-4 pb-6 outline-none text-left`}
            >
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 pt-1.5">
                        <h2 className="text-[24px] leading-[1.25] font-extrabold tracking-[-0.01em]">{title}</h2>
                        {detail && <p className="mt-0.5 text-[17px] text-fg-secondary">{detail}</p>}
                    </div>
                    <button type="button" onClick={() => close.current()} aria-label="Close" className="shrink-0 -mr-2 flex h-11 w-11 items-center justify-center text-fg-secondary hover:text-fg"><X size={24} aria-hidden="true" /></button>
                </div>
                {children}
            </div>
        </div>,
        document.body,
    );
}
