'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { addGame, type Result } from '../../app/actions/players';
import { FIRST_YEAR, MONTHS, SYSTEMS } from '../../lib/players/types';
import { Dropdown, TextField } from '../look/controls';
import { button } from '../look/styles';
import HandheldPhoto from './HandheldPhoto';
import HandheldPicker from './HandheldPicker';
import { PickStars, Stars } from './Stars';
import { Narrow, Say, Title } from './Narrow';
import { useHandhelds } from './useHandhelds';

type Device = { id: string | null; name: string };
const label = 'text-[24px] leading-[1.3] font-bold';

/** `mine`: handhelds on the player's shelf, the last used first. `start`: the slug of the console
 *  page they came from. */
export default function AddGame({ mine, start }: { mine: Device[]; start: string | null }) {
    const { list, failed } = useHandhelds();
    const byId = useMemo(() => new Map((list ?? []).map((h) => [h.id, h])), [list]);
    const now = new Date();
    const [title, setTitle] = useState('');
    const [system, setSystem] = useState('');
    // What was tapped; until then the console page they came from, or the last one they used.
    const [picked, setPicked] = useState<Device | null>(null);
    const [extra, setExtra] = useState<Device[]>([]);
    const [searching, setSearching] = useState(false);
    const [month, setMonth] = useState(String(now.getMonth() + 1));
    const [year, setYear] = useState(String(now.getFullYear()));
    const [rating, setRating] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<{ title: string; line: string; device: Device; rating: number | null } | null>(null);

    const from = start ? list?.find((h) => h.slug === start) : undefined;
    const same = (a: Device, b: Device) => (a.id || b.id ? a.id === b.id : a.name === b.name);
    const devices = [...extra, ...(from ? [{ id: from.id, name: from.name }] : []), ...mine]
        .filter((d, i, a) => a.findIndex((x) => same(x, d)) === i);
    const device = picked ?? (from || !start || failed || list ? devices[0] ?? null : null);
    const nameOf = (d: Device, short = false) => { const h = d.id ? byId.get(d.id) : null; return h ? (short ? h.short : h.name) : d.name; };

    const use = (d: Device) => { setExtra((x) => [d, ...x]); setPicked(d); setSearching(false); };

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!system) { setError('Pick the system the game is for.'); return; }
        if (!device) { setError('Pick what you played it on.'); return; }
        setBusy(true);
        setError(null);
        const r = await addGame({
            title, system, consoleId: device.id, deviceName: nameOf(device), year: Number(year), month: month ? Number(month) : null, rating,
        }).catch((): Result => ({ ok: false, message: 'Something went wrong. Please try again.' }));
        setBusy(false);
        if (!r.ok) { setError(r.message); return; }
        setDone({ title: title.trim(), line: month ? `${MONTHS[Number(month) - 1]} ${year}` : year, device, rating });
    };
    const again = () => { setDone(null); setTitle(''); setRating(null); setPicked(device); };

    if (done) {
        const h = done.device.id ? byId.get(done.device.id) ?? null : null;
        return (
            <Narrow>
                <div role="status" className="bg-band text-band-ink px-7 pt-9 overflow-hidden">
                    <p className="text-[21px]">Beaten on the {nameOf(done.device)}</p>
                    <h1 className="mt-1.5 text-[42px] lg:text-[48px] leading-[1.04] font-extrabold tracking-[-0.02em] break-words">{done.title}</h1>
                    <p className="mt-3">{done.line}</p>
                    {done.rating && <p className="mt-3 inline-flex px-3 py-2 bg-band-ink"><Stars n={done.rating} /></p>}
                    <div className="mt-6 flex justify-center [--tall:200px]"><HandheldPhoto handheld={h} /></div>
                    <div aria-hidden="true" className="h-2 -mx-7 bg-band-ink" />
                </div>
                <Link href="/profile" prefetch={false} className={`${button.main} w-full mt-5`}>See my profile</Link>
                <button type="button" onClick={again} className={`${button.line} w-full mt-2.5`}>Add another game</button>
            </Narrow>
        );
    }

    return (
        <Narrow>
            <Title>Add a game you beat</Title>
            <form onSubmit={submit} className="mt-8 flex flex-col gap-9">
                <section>
                    <h2 className={label}>Which game?</h2>
                    <div className="mt-3 flex flex-col gap-4">
                        <TextField label="Name" value={title} required maxLength={120} placeholder="For example: Metroid Fusion" onChange={(e) => setTitle(e.target.value)} />
                        <Dropdown label="Made for" value={system} onChange={setSystem} options={[{ value: '', label: 'Pick a system' }, ...SYSTEMS.map((s) => ({ value: s, label: s }))]} />
                    </div>
                </section>

                <section>
                    <h2 className={label}>What did you play it on?</h2>
                    {devices.length > 0 && (
                        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            {devices.map((d) => {
                                const on = !!device && same(d, device);
                                return (
                                    <button key={d.id ?? d.name} type="button" aria-pressed={on} onClick={() => setPicked(d)} className={`flex flex-col border-2 text-left text-[17px] leading-[1.3] font-bold ${on ? 'border-link bg-band text-band-ink' : 'border-line hover:border-fg-secondary'}`}>
                                        <span className="w-full h-[84px] px-3 pb-1.5 flex items-end justify-center bg-band text-band-ink [--tall:68px]">{(list || failed || !d.id) && <HandheldPhoto handheld={d.id ? byId.get(d.id) ?? null : null} />}</span>
                                        <span className="px-2.5 pt-2 pb-2.5 break-words min-w-0 w-full">{nameOf(d, true)}</span>
                                    </button>
                                );
                            })}
                            {!searching && <button type="button" onClick={() => setSearching(true)} className="min-h-[124px] px-2 border-2 border-dashed border-line-strong text-[17px] font-bold hover:border-fg-secondary">Another handheld</button>}
                        </div>
                    )}
                    {(searching || (devices.length === 0 && (list || failed))) && (
                        <div className="mt-4"><HandheldPicker list={list ?? []} onPick={(h) => use({ id: h.id, name: h.name })} onOther={(name) => use({ id: null, name })} /></div>
                    )}
                    {!list && !failed && devices.length === 0 && <p className="mt-3 text-fg-secondary">Loading the handhelds…</p>}
                </section>

                <section>
                    <h2 className={label}>When did you finish it?</h2>
                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                        <Dropdown label="Month" value={month} onChange={setMonth} options={[{ value: '', label: 'Not sure' }, ...MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))]} />
                        <Dropdown label="Year" value={year} onChange={setYear} options={Array.from({ length: now.getFullYear() - FIRST_YEAR + 1 }, (_, i) => String(now.getFullYear() - i)).map((y) => ({ value: y, label: y }))} />
                    </div>
                </section>

                <section>
                    <h2 className={label}>How many stars?</h2>
                    <p className="mt-1 text-fg-secondary">You can skip this, or change it later.</p>
                    <div className="mt-1.5"><PickStars label="Stars" value={rating} onChange={setRating} size={32} /></div>
                </section>

                <div className="flex flex-col gap-4">
                    {error && <Say kind="error">{error}</Say>}
                    <button type="submit" disabled={busy} className={button.main}>{busy ? 'Adding…' : 'Add to my profile'}</button>
                </div>
            </form>
        </Narrow>
    );
}
