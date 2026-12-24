'use client';

/* Sign in, make a profile, forgot password. Email and password, with a code typed in where the
 * address has to be checked; no links to follow (owner, 24 Dec 2026). */

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { retroAuth } from '../../lib/auth';
import { nameProblem, PASSWORD_MIN } from '../../lib/players/types';
import { Narrow, Say, Title } from '../../components/player/Narrow';
import { field, button, inlineLink } from '../../components/look/styles';

type Step = 'in' | 'new' | 'code' | 'forgot' | 'reset' | 'password';
type Fault = { code?: string; status?: number; message?: string };

const PLAIN: Record<string, string> = {
    invalid_credentials: 'That email and password don’t match. Try again.',
    email_not_confirmed: 'Your email is not confirmed yet.',
    otp_expired: 'That code is wrong or too old. Check it, or ask for a new one.',
    over_email_send_rate_limit: 'We just sent an email. Wait a minute before asking for another.',
    over_request_rate_limit: 'Too many tries. Wait a few minutes and try again.',
    weak_password: 'That password is too easy to guess. Pick another one.',
    same_password: 'That is your old password. Pick a new one.',
    email_address_invalid: 'That email address does not look right.',
    validation_failed: 'That email address does not look right.',
    signup_disabled: 'New profiles are closed right now.',
};
const plain = (e: Fault) => PLAIN[e.code ?? ''] ?? (e.status === 429 ? PLAIN.over_request_rate_limit : 'Something went wrong. Please try again.');

/** Only our own pages, so a link can't send someone elsewhere after signing in. */
function whereTo(): string {
    const next = new URLSearchParams(window.location.search).get('next') ?? '';
    return /^\/profile(\/add)?(\?handheld=[a-z0-9-]+)?$/.test(next) ? next : '/profile';
}

function Field({ label, hint, value, onChange, ...rest }: { label: string; hint?: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
    const id = `f-${rest.name}`;
    return (
        <div>
            <label htmlFor={id} className="block font-bold">{label}</label>
            {hint && <p id={`${id}-h`} className="mt-0.5 text-[17px] leading-[1.45] text-fg-secondary">{hint}</p>}
            <input id={id} required aria-describedby={hint ? `${id}-h` : undefined} value={value} onChange={(e) => onChange(e.target.value)} className={`${field} mt-2`} {...rest} />
        </div>
    );
}

export default function LoginPage() {
    const [step, setStep] = useState<Step>('in');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [said, setSaid] = useState<string | null>(null);

    // The page is static, so ?new=1 is read in the browser.
    useEffect(() => {
        if (new URLSearchParams(window.location.search).has('new')) setStep('new');
    }, []);

    const go = (to: Step) => { setStep(to); setError(null); setSaid(null); setCode(''); if (to !== 'code') setPassword(''); };
    // A full page load, so the server reads the fresh sign-in.
    const enter = () => window.location.assign(whereTo());

    const run = (work: () => Promise<void>) => async (e?: FormEvent) => {
        e?.preventDefault();
        setBusy(true); setError(null); setSaid(null);
        try { await work(); } catch (err) { setError(plain(err as Fault)); setBusy(false); return; }
        setBusy(false);
    };
    const address = email.trim();
    const digits = code.replace(/\D/g, '');
    const must = <T extends { error: Fault | null }>(r: T) => { if (r.error) throw r.error; return r; };

    const signIn = run(async () => {
        const { error: e } = await retroAuth.signIn(address, password);
        if (e?.code === 'email_not_confirmed') {
            // They left before typing the code. Send a fresh one and carry on from there.
            must(await retroAuth.resendSignUp(address));
            go('code');
            return;
        }
        must({ error: e });
        enter();
    });
    const signUp = run(async () => {
        const wrong = nameProblem(name.trim()) ?? (password.length < PASSWORD_MIN ? `Your password needs at least ${PASSWORD_MIN} characters.` : null);
        if (wrong) { setError(wrong); return; }
        const { data } = must(await retroAuth.signUp(address, password, name.trim()));
        if (data.session) enter(); else go('code');
    });
    const confirm = run(async () => { must(await retroAuth.confirmSignUp(address, digits)); enter(); });
    const again = run(async () => { must(await retroAuth.resendSignUp(address)); setSaid('We sent a new code.'); });
    const forgot = run(async () => { must(await retroAuth.askPasswordReset(address)); go('reset'); });
    const reset = run(async () => { must(await retroAuth.confirmPasswordReset(address, digits)); go('password'); });
    const newPassword = run(async () => {
        if (password.length < PASSWORD_MIN) { setError(`Your password needs at least ${PASSWORD_MIN} characters.`); return; }
        must(await retroAuth.updateUserPassword(password));
        enter();
    });

    const form = (onSubmit: (e: FormEvent) => void, label: string, fields: ReactNode, below?: ReactNode) => (
        <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-6">
            {error && <Say kind="error">{error}</Say>}
            {said && <Say kind="success">{said}</Say>}
            {fields}
            <button type="submit" disabled={busy} className={`${button.main} mt-1.5`}>{busy ? 'One moment…' : label}</button>
            {below}
        </form>
    );
    const emailField = (hint?: string) => <Field label="Email" name="email" type="email" autoComplete="email" hint={hint} value={email} onChange={setEmail} />;
    const codeField = <Field label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} autoFocus value={code} onChange={setCode} />;
    const quiet = (to: Step, text: string) => <button type="button" onClick={() => go(to)} className={`${inlineLink} min-h-[44px] self-start text-left`}>{text}</button>;

    return (
        <Narrow>
            {step === 'in' && (
                <>
                    <Title>Sign in</Title>
                    {form(signIn, 'Sign in', <>
                        {emailField()}
                        <div>
                            <Field label="Password" name="password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
                            <div className="mt-1.5">{quiet('forgot', 'Forgot your password?')}</div>
                        </div>
                    </>)}
                    <button type="button" onClick={() => go('new')} className={`${button.line} w-full mt-7`}>Make a new profile</button>
                </>
            )}
            {step === 'new' && (
                <>
                    <Title>Make your profile</Title>
                    <p className="mt-3">Keep your handhelds and the games you beat on them in one place.</p>
                    {form(signUp, 'Create my profile', <>
                        <Field label="Name" name="name" autoComplete="nickname" autoCapitalize="none" spellCheck={false} maxLength={20} hint="The name on your profile and in its address." value={name} onChange={setName} />
                        {emailField('For signing in. Nobody else sees it.')}
                        <Field label="Password" name="new-password" type="password" autoComplete="new-password" hint={`At least ${PASSWORD_MIN} characters.`} value={password} onChange={setPassword} />
                    </>)}
                    <p className="mt-4 text-[17px] text-fg-secondary">It starts private. You choose when to share it.</p>
                    <button type="button" onClick={() => go('in')} className={`${button.line} w-full mt-7`}>I already have a profile</button>
                </>
            )}
            {step === 'code' && (
                <>
                    <Title>Check your email</Title>
                    <p className="mt-3">We sent a code to <strong className="break-words">{address}</strong>. Type it here to finish.</p>
                    {form(confirm, 'Finish', codeField, (
                        <div className="flex flex-col">
                            <button type="button" disabled={busy} onClick={() => again()} className={`${inlineLink} min-h-[44px] self-start`}>Send me a new code</button>
                            {quiet('in', 'No code? You may already have a profile. Sign in')}
                        </div>
                    ))}
                </>
            )}
            {step === 'forgot' && (
                <>
                    <Title>Forgot your password?</Title>
                    <p className="mt-3">We send a code to your email. With it you can pick a new password.</p>
                    {form(forgot, 'Send me a code', emailField(), quiet('in', 'Back to signing in'))}
                </>
            )}
            {step === 'reset' && (
                <>
                    <Title>Check your email</Title>
                    <p className="mt-3">If <strong className="break-words">{address}</strong> has a profile, a code is on its way there.</p>
                    {form(reset, 'Go on', codeField, quiet('forgot', 'Send me a new code'))}
                </>
            )}
            {step === 'password' && (
                <>
                    <Title>Pick a new password</Title>
                    {form(newPassword, 'Save and go to my profile', <Field label="New password" name="new-password" type="password" autoComplete="new-password" autoFocus hint={`At least ${PASSWORD_MIN} characters.`} value={password} onChange={setPassword} />)}
                </>
            )}
        </Narrow>
    );
}
