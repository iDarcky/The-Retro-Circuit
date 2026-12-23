'use client';

/* "Suggest a fix": a small prompt at the foot of a console or brand page that opens a
 * form. Reports land in the error_reports table and are worked through at
 * /admin/reports. The page stays static: the form posts through a server action. */

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, Flag, X } from 'lucide-react';
import { submitErrorReport } from '../../app/actions/error-reports';
import { Input, Select } from './Field';

const CONSOLE_FIELDS = [
    'Price', 'Release date', 'Chip or CPU', 'Graphics', 'Memory or storage', 'Screen',
    'Battery', 'Size or weight', 'Controls', 'Operating system', 'Emulation results',
    'Photo', 'Description', 'Buy link', 'Something is missing', 'Other',
];
const BRAND_FIELDS = [
    'Name', 'Logo', 'Description', 'Country', 'Website', 'A handheld is missing',
    'A handheld is listed under the wrong brand', 'Other',
];

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500';
const primary = `inline-flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white font-mono text-ds-label px-5 py-3 transition-colors disabled:opacity-50 ${focus}`;
const secondary = `inline-flex items-center justify-center gap-2 border border-fg-muted text-fg font-mono text-ds-label px-5 py-3 hover:bg-fg hover:text-surface-page transition-colors ${focus}`;
const area = 'w-full bg-surface-raised border border-line px-3 py-2.5 text-ds-body text-fg placeholder:text-fg-muted ' +
    'focus:outline-none focus:border-fg-secondary transition-colors duration-150 resize-y';

type Props = {
    targetType: 'console' | 'brand';
    targetId?: string | null;
    targetSlug: string;
    targetName: string;
    /** The configuration the visitor is looking at, for consoles with several. */
    variantName?: string | null;
    /** `card`: a box with a button. `line`: one sentence with a link (console pages). */
    look?: 'card' | 'line';
    className?: string;
};

export default function SuggestFix({ targetType, targetId, targetSlug, targetName, variantName, look = 'card', className = '' }: Props) {
    const fields = targetType === 'console' ? CONSOLE_FIELDS : BRAND_FIELDS;
    const [open, setOpen] = useState(false);
    const [sending, setSending] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const openedAt = useRef(0);
    const dialog = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);

    const start = () => {
        openedAt.current = Date.now();
        setDone(false);
        setError(null);
        setOpen(true);
    };
    const close = () => {
        setOpen(false);
        trigger.current?.focus();
    };

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
        window.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.current?.focus();
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [open]);

    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? '');
        setSending(true);
        setError(null);
        try {
            const r = await submitErrorReport({
                targetType,
                targetId: targetId ?? null,
                targetSlug,
                targetName,
                variantName: variantName ?? undefined,
                field: get('field'),
                problem: get('problem'),
                suggestedFix: get('fix'),
                sourceUrl: get('source'),
                email: get('email'),
                website: get('website'),
                openedAt: openedAt.current,
            });
            if (r.ok) setDone(true);
            else setError(r.message);
        } catch {
            setError('Something went wrong. Please try again.');
        } finally {
            setSending(false);
        }
    };

    return (
        <>
            {look === 'line' ? (
                <p className={`text-fg-secondary ${className}`}>
                    Spotted a mistake?{' '}
                    <button ref={trigger} type="button" onClick={start} className="inline-flex items-center min-h-[44px] text-link underline underline-offset-4 decoration-1 hover:text-fg hover:decoration-2">
                        Suggest a fix
                    </button>
                </p>
            ) : (
                <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-line bg-surface-card px-4 py-4 ${className}`}>
                    <p className="text-ds-body text-fg-secondary">
                        Spot something wrong or missing on this page?
                    </p>
                    <button ref={trigger} type="button" onClick={start} className={`${secondary} shrink-0 py-2.5`}>
                        <Flag size={14} aria-hidden="true" /> Suggest a fix
                    </button>
                </div>
            )}

            {/* Portalled to <body>: the page content sits in its own stacking context,
                which would otherwise leave the header drawn over the dialog. */}
            {open && createPortal(
                <div className="fixed inset-0 z-[100] bg-black/80 flex items-end sm:items-center justify-center sm:p-4" onClick={close}>
                    <div
                        ref={dialog}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="suggest-fix-title"
                        tabIndex={-1}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-surface-card border border-line w-full sm:max-w-[520px] max-h-[100dvh] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 outline-none"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                                <h2 id="suggest-fix-title" className="font-pixel text-ds-caption text-fg leading-relaxed">Suggest a fix</h2>
                                <p className="mt-1 font-mono text-ds-caption text-fg-muted truncate">
                                    {targetName}{variantName ? ` · ${variantName}` : ''}
                                </p>
                            </div>
                            <button type="button" onClick={close} aria-label="Close" className={`p-2 -mr-2 -mt-1 text-fg-muted hover:text-fg ${focus}`}><X size={18} /></button>
                        </div>

                        {done ? (
                            <div className="mt-6">
                                <div className="flex items-center gap-2 text-status-success font-mono text-ds-label">
                                    <Check size={16} aria-hidden="true" /> Thanks, we got it
                                </div>
                                <p className="mt-3 text-ds-body text-fg-secondary">
                                    We check every report by hand and fix the page if it holds up.
                                </p>
                                <button type="button" onClick={close} className={`${secondary} mt-6 w-full`}>Close</button>
                            </div>
                        ) : (
                            <form onSubmit={submit} className="mt-5 flex flex-col gap-4" noValidate>
                                <Select label="What is it about?" name="field" options={fields} defaultValue={fields[0]} />

                                <label className="flex flex-col gap-1.5">
                                    <span className="font-mono text-ds-caption text-fg-muted">What is wrong?</span>
                                    <textarea name="problem" required minLength={5} maxLength={2000} rows={4} className={area}
                                        placeholder={targetType === 'console' ? 'For example: the battery is 5,000 mAh, not 4,000.' : 'For example: the logo is out of date.'} />
                                </label>

                                <Input label="Correct value (optional)" name="fix" maxLength={500} placeholder="What it should say" />
                                <Input label="Source (optional)" name="source" type="url" inputMode="url" maxLength={500} placeholder="https://" />
                                <Input label="Your email, if you want a reply (optional)" name="email" type="email" inputMode="email" maxLength={200} placeholder="you@example.com" />

                                {/* Honeypot: hidden from people and screen readers, filled by bots. */}
                                <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                                    <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
                                </div>

                                <p className="min-h-[1.25rem] font-mono text-ds-caption text-status-error" aria-live="polite">{error}</p>

                                <div className="grid grid-cols-2 gap-2 -mt-2">
                                    <button type="button" onClick={close} className={secondary}>Cancel</button>
                                    <button type="submit" disabled={sending} className={primary}>{sending ? 'Sending...' : 'Send'}</button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>,
                document.body,
            )}
        </>
    );
}
