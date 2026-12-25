'use client';

import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { subscribeEmail } from '../../app/actions/subscribers';
import { button, COLUMN, field, h2, WIDE } from '../look/styles';

type Status = 'idle' | 'loading' | 'success' | 'error';

/* The newsletter sign-up. Uses the existing subscribers action.
 * The homepage uses it `wide`, without a box; guides use `inline` inside the article column, with
 * their own source so sign-ups can be told apart. */
type Props = { source?: string; inline?: boolean; wide?: boolean; title?: string; blurb?: string };

export default function Newsletter({
    source = 'homepage',
    inline = false,
    wide = false,
    title = 'Stay in the loop',
    blurb = 'New handhelds, price drops and buying guides, once a month. No spam, unsubscribe any time.',
}: Props = {}) {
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
        <section className={inline ? 'mt-12' : wide ? `${WIDE} py-12 lg:py-24` : `${COLUMN} pt-8 lg:pt-12`} aria-labelledby={headingId}>
            <div className={`${wide ? '' : 'bg-surface-card px-5 lg:px-8 py-7 lg:py-8'} flex flex-col gap-5 ${inline ? '' : 'lg:flex-row lg:items-center lg:gap-14'}`}>
                <div className="flex-1">
                    <h2 id={headingId} className={wide ? 'home-title' : `${h2} !mt-0`}>{title}</h2>
                    <p className={wide ? 'mt-3 lg:mt-5 max-w-[52ch] text-[19px] lg:text-[22px] leading-[1.4] text-fg-secondary' : 'mt-2 max-w-[52ch]'}>{blurb}</p>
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
