'use client';

import { useState } from 'react';
import type { Handheld } from '../../lib/players/types';
import { TextField } from '../look/controls';
import HandheldPhoto from './HandheldPhoto';

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();

/** Type a few letters, tap the handheld. `onOther` lets a name in that we don't list. */
export default function HandheldPicker({ list, onPick, onOther }: { list: Handheld[]; onPick: (h: Handheld) => void; onOther?: (name: string) => void }) {
    const [q, setQ] = useState('');
    const words = plain(q).split(' ').filter(Boolean);
    const found = words.length ? list.filter((h) => { const n = plain(h.name); return words.every((w) => n.includes(w)); }).slice(0, 8) : [];
    return (
        <div>
            <TextField label="Name of the handheld" type="search" value={q} maxLength={80} autoFocus placeholder="For example: Pocket 6" onChange={(e) => setQ(e.target.value)} />
            <div aria-live="polite">
                {found.length > 0 && (
                    <ul className="mt-3 border-b border-line">
                        {found.map((h) => (
                            <li key={h.id} className="border-t border-line">
                                <button type="button" onClick={() => onPick(h)} className="flex items-center gap-4 w-full min-h-[64px] py-2 text-left font-bold leading-[1.3] hover:text-link">
                                    <span className="shrink-0 flex items-end justify-center w-[76px] h-[48px] px-1 pb-1 bg-band text-band-ink [--tall:40px]"><HandheldPhoto handheld={h} /></span>
                                    {h.name}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                {words.length > 0 && found.length === 0 && <p className="mt-3 text-fg-secondary">We don’t have a handheld with that name{onOther ? '.' : ' yet.'}</p>}
            </div>
            {onOther && q.trim() && (
                <button type="button" onClick={() => onOther(q.trim())} className="mt-3 min-h-[44px] text-left text-link underline underline-offset-4 decoration-1 hover:text-fg break-words">
                    Not in the list? Use “{q.trim()}”
                </button>
            )}
        </div>
    );
}
