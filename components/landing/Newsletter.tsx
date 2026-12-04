'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { subscribeEmail } from '../../app/actions/subscribers';

type Status = 'idle' | 'loading' | 'success' | 'error';

/* The newsletter sign-up, on the design system. Uses the existing subscribers action.
 * The homepage uses it full width; guides use `inline` inside the article column, with
 * their own source so sign-ups can be told apart. */
type Props = { source?: string; inline?: boolean; title?: string; blurb?: string };

export default function Newsletter({
    source = 'homepage',
    inline = false,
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
        <section className={inline ? 'mt-12' : 'px-5 md:px-12 pt-6'} aria-labelledby={headingId}>
            <div className={`${inline ? '' : 'max-w-[1200px] mx-auto '}border border-line bg-surface-card px-5 py-6 md:px-8 md:py-8 flex flex-col md:flex-row md:items-center gap-5 md:gap-10`}>
                <div className="flex-1">
                    <h2 id={headingId} className="font-pixel text-ds-title text-fg">{title}</h2>
                    <p className="mt-3 max-w-[56ch] text-ds-body text-fg-secondary leading-relaxed">
                        {blurb}
                    </p>
                </div>
                {status === 'success' ? (
                    <p className="font-mono text-ds-label text-status-success" role="status">{message}</p>
                ) : (
                    <form onSubmit={submit} className="w-full md:w-auto">
                        <div className="flex gap-2">
                            <label htmlFor={inputId} className="sr-only">Email address</label>
                            <input
                                id={inputId}
                                type="email"
                                required
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); if (status === 'error') setStatus('idle'); }}
                                placeholder="you@example.com"
                                className="min-w-0 flex-1 md:w-64 h-11 px-3 bg-surface-raised border border-line text-ds-body text-fg placeholder:text-fg-muted focus:outline-none focus:border-fg-secondary transition-colors"
                            />
                            <button
                                type="submit"
                                disabled={status === 'loading'}
                                className="shrink-0 inline-flex items-center gap-2 h-11 px-4 border border-fg-muted text-fg hover:bg-fg hover:text-surface-page font-mono text-ds-label transition-colors disabled:opacity-50"
                            >
                                {status === 'loading' ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <>Subscribe <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" /></>}
                            </button>
                        </div>
                        {status === 'error' && <p className="mt-2 font-mono text-ds-caption text-status-error" role="alert">{message}</p>}
                    </form>
                )}
            </div>
        </section>
    );
}
