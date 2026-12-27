'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { addHandheld, deleteAccount, rateGame, removeGame, removeHandheld, saveDetails, setPublic, type Result } from '../../app/actions/players';
import { retroAuth } from '../../lib/auth';
import type { Handheld, Player, PlayerPage } from '../../lib/players/types';
import Mascot from '../console-v2/Mascot';
import { KINDS, type Kind } from '../console-v2/kind';
import Dialog from '../look/Dialog';
import { TextField } from '../look/controls';
import { button, bandLink, inlineLink } from '../look/styles';
import HandheldPicker from './HandheldPicker';
import ProfileView, { type Slot } from './ProfileView';
import { useHandhelds } from './useHandhelds';

const Problem = ({ children }: { children: string | null }) => <p role="alert" className="min-h-[1.5em] text-[17px] text-status-error">{children}</p>;

function EditDialog({ player, onClose, onSaved }: { player: Player; onClose: () => void; onSaved: () => void }) {
    const [mascot, setMascot] = useState<Kind>(player.mascot);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? '');
        setBusy(true);
        const r = await saveDetails({ mascot, playing_now: get('now'), playing_on: get('on'), favourite: get('fav') }).catch((): Result => ({ ok: false, message: 'Something went wrong. Please try again.' }));
        setBusy(false);
        if (r.ok) onSaved(); else setError(r.message);
    };
    return (
        <Dialog title="Edit my profile" onClose={onClose}>
            <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
                <fieldset>
                    <legend className="text-[17px] text-fg-secondary">Your mascot</legend>
                    <div className="mt-1.5 grid grid-cols-4 gap-2">
                        {(Object.keys(KINDS) as Kind[]).map((k) => (
                            <button key={k} type="button" aria-pressed={mascot === k} aria-label={KINDS[k].mascot} onClick={() => setMascot(k)} className={`flex items-center justify-center h-[84px] p-2.5 bg-band border-4 [&_.cp-walk]:animate-none ${mascot === k ? 'border-buy' : 'border-transparent'}`}>
                                <span className="block w-[52px] max-w-full"><Mascot kind={k} /></span>
                            </button>
                        ))}
                    </div>
                </fieldset>
                <TextField label="Playing now" name="now" maxLength={120} defaultValue={player.playing_now ?? ''} />
                <TextField label="On which handheld?" name="on" maxLength={80} defaultValue={player.playing_on ?? ''} placeholder="For example: Pocket 6" />
                <TextField label="Favourite game" name="fav" maxLength={120} defaultValue={player.favourite ?? ''} />
                <Problem>{error}</Problem>
                <button type="submit" disabled={busy} className={button.main}>{busy ? 'Saving…' : 'Save'}</button>
            </form>
        </Dialog>
    );
}

function AddHandheldDialog({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
    const { list, failed } = useHandhelds();
    const [error, setError] = useState<string | null>(null);
    const pick = async (h: Handheld) => {
        setError(null);
        const r = await addHandheld(h.id).catch((): Result => ({ ok: false, message: 'Something went wrong. Please try again.' }));
        if (r.ok) onAdded(); else setError(r.message);
    };
    return (
        <Dialog title="Add a handheld" detail="It goes on your shelf." onClose={onClose}>
            <div className="mt-5 min-h-[300px]">
                {list ? <HandheldPicker list={list} onPick={pick} /> : <p className="text-fg-secondary">{failed ? 'The list did not load. Close this and try again.' : 'Loading the list…'}</p>}
                <Problem>{error}</Problem>
            </div>
        </Dialog>
    );
}

/** Asks once before a handheld goes, and says how many games go with it. */
function TakeOffDialog({ slot, onClose, onDone }: { slot: Slot; onClose: () => void; onDone: () => void }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const n = slot.games;
    const go = async () => {
        setBusy(true);
        setError(null);
        const r = await removeHandheld(slot.consoleId, slot.label).catch((): Result => ({ ok: false, message: 'Something went wrong. Please try again.' }));
        if (r.ok) { onDone(); return; }
        setBusy(false);
        setError(r.message);
    };
    return (
        <Dialog title="Are you sure?" onClose={onClose}>
            <p className="mt-3 break-words">
                This takes the <b>{slot.label}</b> off your shelf.{' '}
                {n > 0 ? <>The {n === 1 ? 'game' : `${n} games`} you beat on it will be deleted too. It can’t be undone.</> : 'You can add it again any time.'}
            </p>
            <div className="mt-4 flex flex-col gap-3">
                <Problem>{error}</Problem>
                <button type="button" disabled={busy} onClick={go} className={button.main}>{busy ? 'Taking it off…' : n > 0 ? `Take it off and delete ${n === 1 ? 'the game' : `${n} games`}` : 'Take it off'}</button>
                <button type="button" disabled={busy} onClick={onClose} className={button.line}>Keep it</button>
            </div>
        </Dialog>
    );
}

function DeleteDialog({ name, onClose }: { name: string; onClose: () => void }) {
    const [typed, setTyped] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const go = async () => {
        setBusy(true);
        const r = await deleteAccount().catch((): Result => ({ ok: false, message: 'Something went wrong. Please try again.' }));
        if (r.ok) { window.location.assign('/'); return; }
        setBusy(false);
        setError(r.message);
    };
    return (
        <Dialog title="Delete my account" onClose={onClose}>
            <p className="mt-3">This deletes your profile, your shelf, your games and your email address. It can’t be undone.</p>
            <div className="mt-4 flex flex-col gap-3">
                <TextField label={`Type ${name} to go on`} value={typed} onChange={(e) => setTyped(e.target.value)} />
                <Problem>{error}</Problem>
                <button type="button" disabled={busy || typed.trim().toLowerCase() !== name.toLowerCase()} onClick={go} className={button.main}>{busy ? 'Deleting…' : 'Delete everything'}</button>
                <button type="button" onClick={onClose} className={button.line}>Keep my account</button>
            </div>
        </Dialog>
    );
}

export default function OwnProfile({ player, games, shelf, isAdmin }: PlayerPage & { isAdmin: boolean }) {
    const router = useRouter();
    const [dialog, setDialog] = useState<'edit' | 'handheld' | 'delete' | null>(null);
    const [leaving, setLeaving] = useState<Slot | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = async (work: Promise<Result>) => {
        setError(null);
        const r = await work.catch((): Result => ({ ok: false, message: 'Something went wrong. Please try again.' }));
        if (r.ok) router.refresh(); else setError(r.message);
    };
    const done = () => { setDialog(null); router.refresh(); };
    const link = `${bandLink} min-h-[44px] font-bold`;

    return (
        <>
            <ProfileView
                player={player}
                games={games}
                shelf={shelf}
                tools={{
                    main: games.length > 0 ? <Link href="/profile/add" prefetch={false} className={button.main}>Add a game you beat</Link> : null,
                    seen: (
                        <div className="mt-5">
                            <div className="flex flex-wrap items-center gap-x-[18px]">
                                <span aria-live="polite">{player.is_public ? 'Anyone with the link can see this page.' : 'Only you can see this page.'}</span>
                                <button type="button" disabled={busy} onClick={async () => { setBusy(true); await run(setPublic(!player.is_public)); setBusy(false); }} className={link}>{player.is_public ? 'Make it private' : 'Make it public'}</button>
                                {player.is_public && <Link href={`/u/${player.slug}`} prefetch={false} className={`${link} inline-flex items-center`}>See what others see</Link>}
                                <button type="button" onClick={() => setDialog('edit')} className={link}>Edit</button>
                            </div>
                            {error && <p role="alert" className="mt-2 px-4 py-2.5 bg-band-ink text-status-error">{error}</p>}
                        </div>
                    ),
                    empty: (
                        <div>
                            <p className="mb-5 text-fg-secondary">Start with the last one you finished.</p>
                            <Link href="/profile/add" prefetch={false} className={button.main}>Add a game you beat</Link>
                        </div>
                    ),
                    foot: (
                        <div className="mt-12 pt-5 border-t border-line flex flex-wrap items-center gap-x-8 gap-y-1">
                            {isAdmin && <Link href="/admin" prefetch={false} className={`${inlineLink} py-2.5`}>Open the admin</Link>}
                            <button type="button" onClick={async () => { await retroAuth.signOut(); window.location.assign('/'); }} className={`${inlineLink} min-h-[44px]`}>Sign out</button>
                            {!isAdmin && <button type="button" onClick={() => setDialog('delete')} className={`${inlineLink} min-h-[44px]`}>Delete my account</button>}
                        </div>
                    ),
                    onAddHandheld: () => setDialog('handheld'),
                    onRemoveGame: (g) => run(removeGame(g.id)),
                    onRateGame: (g, n) => run(rateGame(g.id, n)),
                    onRemoveHandheld: setLeaving,
                }}
            />
            {dialog === 'edit' && <EditDialog player={player} onClose={() => setDialog(null)} onSaved={done} />}
            {dialog === 'handheld' && <AddHandheldDialog onClose={() => setDialog(null)} onAdded={done} />}
            {leaving && <TakeOffDialog slot={leaving} onClose={() => setLeaving(null)} onDone={() => { setLeaving(null); router.refresh(); }} />}
            {dialog === 'delete' && <DeleteDialog name={player.name} onClose={() => setDialog(null)} />}
        </>
    );
}
