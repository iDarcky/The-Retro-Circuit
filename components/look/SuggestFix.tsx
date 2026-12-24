'use client';

/* "Suggest a fix": one line at the foot of a console or brand page that opens a form. Reports
 * land in the error_reports table and are worked through at /admin/reports. The page stays
 * static: the form posts through a server action. */

import { useRef, useState, type FormEvent } from 'react';
import { submitErrorReport } from '../../app/actions/error-reports';
import { PixelMark } from '../console-v2/PixelIcon';
import { Dropdown, TextArea, TextField } from './controls';
import Dialog from './Dialog';
import { button, inlineLink } from './styles';

const CONSOLE_FIELDS = [
    'Price', 'Release date', 'Chip or CPU', 'Graphics', 'Memory or storage', 'Screen',
    'Battery', 'Size or weight', 'Controls', 'Operating system', 'Emulation results',
    'Photo', 'Description', 'Buy link', 'Something is missing', 'Other',
];
const BRAND_FIELDS = [
    'Name', 'Logo', 'Description', 'Country', 'Website', 'A handheld is missing',
    'A handheld is listed under the wrong brand', 'Other',
];

type Props = {
    targetType: 'console' | 'brand';
    targetId?: string | null;
    targetSlug: string;
    targetName: string;
    /** The configuration the visitor is looking at, for consoles with several. */
    variantName?: string | null;
    className?: string;
};

export default function SuggestFix({ targetType, targetId, targetSlug, targetName, variantName, className = '' }: Props) {
    const fields = targetType === 'console' ? CONSOLE_FIELDS : BRAND_FIELDS;
    const [open, setOpen] = useState(false);
    const [field, setField] = useState(fields[0]);
    const [sending, setSending] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const openedAt = useRef(0);
    const trigger = useRef<HTMLButtonElement>(null);

    const start = () => {
        openedAt.current = Date.now();
        setField(fields[0]);
        setDone(false);
        setError(null);
        setOpen(true);
    };
    const close = () => {
        setOpen(false);
        trigger.current?.focus();
    };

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
                field,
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
            <p className={`text-fg-secondary ${className}`}>
                Spotted a mistake?{' '}
                <button ref={trigger} type="button" onClick={start} className={`${inlineLink} inline-flex items-center min-h-[44px]`}>Suggest a fix</button>
            </p>

            {open && (
                <Dialog title="Suggest a fix" detail={`${targetName}${variantName ? `, ${variantName}` : ''}`} onClose={close} width="sm:max-w-[560px]">
                    {done ? (
                        <div className="mt-6">
                            <p className="flex items-center gap-3 text-[20px] font-bold"><PixelMark name="yes" className="w-6 h-6 text-status-success" />Thanks, we got it</p>
                            <p className="mt-2 text-fg-secondary">We check every report by hand and fix the page if it holds up.</p>
                            <button type="button" onClick={close} className={`${button.line} mt-6 w-full`}>Close</button>
                        </div>
                    ) : (
                        <form onSubmit={submit} className="mt-5 flex flex-col gap-4" noValidate>
                            <Dropdown label="What is it about?" value={field} onChange={setField} options={fields.map((f) => ({ value: f, label: f }))} />
                            <TextArea
                                label="What is wrong?" name="problem" required minLength={5} maxLength={2000} rows={4}
                                placeholder={targetType === 'console' ? 'For example: the battery is 5,000 mAh, not 4,000.' : 'For example: the logo is out of date.'}
                            />
                            <TextField label="Correct value (optional)" name="fix" maxLength={500} placeholder="What it should say" />
                            <TextField label="Source (optional)" name="source" type="url" inputMode="url" maxLength={500} placeholder="https://" />
                            <TextField label="Your email, if you want a reply (optional)" name="email" type="email" inputMode="email" maxLength={200} placeholder="you@example.com" />

                            {/* Honeypot: hidden from people and screen readers, filled by bots. */}
                            <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                                <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
                            </div>

                            <p className="min-h-[1.5em] text-[17px] text-status-error" aria-live="polite">{error}</p>

                            <div className="grid grid-cols-2 gap-3 -mt-2">
                                <button type="button" onClick={close} className={button.line}>Cancel</button>
                                <button type="submit" disabled={sending} className={button.main}>{sending ? 'Sending...' : 'Send'}</button>
                            </div>
                        </form>
                    )}
                </Dialog>
            )}
        </>
    );
}
