'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createPlayer, type Result } from '../../app/actions/players';
import { TextField } from '../look/controls';
import { button } from '../look/styles';
import { Narrow, Say, Title } from './Narrow';

/** The last step of making a profile, for an account that has none yet: the name on it. Someone
 *  who just signed up only sees this when the name they typed was taken in the meantime. */
export default function PickName({ suggested, problem }: { suggested: string; problem: string | null }) {
    const router = useRouter();
    const [name, setName] = useState(suggested);
    const [error, setError] = useState<string | null>(problem);
    const [busy, setBusy] = useState(false);
    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        const r = await createPlayer(name).catch((): Result => ({ ok: false, message: 'Something went wrong. Please try again.' }));
        if (r.ok) { router.refresh(); return; }
        setBusy(false);
        setError(r.message);
    };
    return (
        <Narrow>
            <Title>Pick your name</Title>
            <p className="mt-3">It is the name on your profile and in its address.</p>
            <form onSubmit={submit} className="mt-7 flex flex-col gap-5">
                {error && <Say kind="error">{error}</Say>}
                <TextField label="Name" value={name} maxLength={20} required autoCapitalize="none" spellCheck={false} onChange={(e) => setName(e.target.value)} />
                <button type="submit" disabled={busy} className={button.main}>{busy ? 'One moment…' : 'Make my profile'}</button>
            </form>
            <p className="mt-4 text-[17px] text-fg-secondary">It starts private. You choose when to share it.</p>
        </Narrow>
    );
}
