'use client';

import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { subscribeEmail } from '../../app/actions/subscribers';
import { button, field, h2 } from '../look/styles';

type Status = 'idle' | 'loading' | 'success' | 'error';

/* The newsletter sign-up inside an article, with a source per article so sign-ups can be told
 * apart. Uses the existing subscribers action. */
type Props = { source: string; title: string; blurb: string };

export default function Newsletter({ source, title, blurb }: Props) {
    const inputId = `newsletter-email-${source}`;
    const headingId = `newsletter-heading-${source}`;
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<Status>('idle');
    const [message, setMessage] = useState('');

    async function submit(e: FormEvent) {
        e.preventDefault();
        if (!email) return;
        setStatus('loading');
        const r = await subscribeEmail(email, source);
        setStatus(r.success ? 'success' : 'error');
        setMessage(r.message);
        if (r.success) setEmail('');
    }

    return (
        <section className="mt-12" aria-labelledby={headingId}>
            <div className="bg-surface-card px-5 lg:px-8 py-7 lg:py-8 flex flex-col gap-5">
                <div className="flex-1">
                    <h2 id={headingId} className={`${h2} !mt-0`}>{title}</h2>
                    <p className="mt-2 max-w-[52ch]">{blurb}</p>
                </div>
                {status === 'success' ? (
                    <p className="text-[19px] font-bold text-status-success" role="status">{message}</p>
                ) : (
                    <form onSubmit={submit} className="w-full lg:w-auto">
                        <div className="flex flex-col sm:flex-row gap-3">
                            <label htmlFor={inputId} className="sr-only">Email address</label>
                            <input
                                id={inputId}
                                type="email"
                                required
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); if (status === 'error') setStatus('idle'); }}
                                placeholder="you@example.com"
                                className={`${field} sm:flex-1 lg:w-[290px]`}
                            />
                            <button type="submit" disabled={status === 'loading'} className={`${button.line} shrink-0 sm:min-w-[150px]`}>
                                {status === 'loading' ? <Loader2 size={22} className="animate-spin" aria-label="Sending" /> : 'Subscribe'}
                            </button>
                        </div>
                        {status === 'error' && <p className="mt-2 text-[17px] text-status-error" role="alert">{message}</p>}
                    </form>
                )}
            </div>
        </section>
    );
}
