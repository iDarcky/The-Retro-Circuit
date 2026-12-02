'use client';
import { useState, useEffect, useRef, type FC } from 'react';
import { supabase } from '../../lib/supabase/client';
import { EmulationProfile } from '../../lib/types';
import { SYSTEM_TIERS } from '../../lib/config/emulation';
import { adminInputClass, adminLabelClass, adminTextareaClass, type SaveState } from './shell/ui';

interface EmulationFormProps {
    variantId: string;
    /** Reports autosave progress to the editor's save bar. */
    onStatus?: (state: SaveState, message?: string) => void;
    narrow?: boolean;
}

/**
 * Emulation grades for one variant. Saves itself a moment after each change, like the
 * rest of the editor.
 *
 * The admin spells a few systems out more fully than the public grid does ("Genesis /
 * Mega Drive" rather than "Genesis"). The set of systems and their order come from
 * SYSTEM_TIERS, so adding a console generation cannot leave this form behind the site.
 */
const ADMIN_LABELS: Record<string, string> = {
    master_system: 'Sega Master System',
    genesis_state: 'Genesis / Mega Drive',
    gbc_state: 'Game Boy Color',
    gba_state: 'Game Boy Advance',
    n64_state: 'Nintendo 64',
    saturn_state: 'Sega Saturn',
    psp_state: 'PlayStation Portable',
    x3ds_state: 'Nintendo 3DS',
    vita_state: 'PlayStation Vita',
    ps2_state: 'PlayStation 2',
    ps3_state: 'PlayStation 3',
    switch_state: 'Nintendo Switch',
};
const adminLabel = (key: string, fallback: string) => ADMIN_LABELS[key] ?? fallback;

const RATINGS = ['N/A', 'Unplayable', 'Struggles', 'Playable', 'Great', 'Perfect'];

const ratingTone = (rating?: string) => {
    switch (rating) {
        case 'Perfect': return 'text-emerald-400';
        case 'Great': return 'text-sky-400';
        case 'Playable': return 'text-yellow-300';
        case 'Struggles': return 'text-orange-400';
        case 'Unplayable': return 'text-rose-400';
        default: return 'text-fg-muted';
    }
};

const tierTitle = (t: string) => t.charAt(0) + t.slice(1).toLowerCase().replace(/: (\w)/, (_, c) => `: ${c.toUpperCase()}`);

export const EmulationForm: FC<EmulationFormProps> = ({ variantId, onStatus, narrow = false }) => {
    const [profile, setProfile] = useState<Partial<EmulationProfile>>({});
    const [loading, setLoading] = useState(true);
    const dirty = useRef(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latest = useRef<Partial<EmulationProfile>>({});

    useEffect(() => {
        const fetchProfile = async () => {
            setLoading(true);
            const { data } = await supabase.from('emulation_profiles').select('*').eq('variant_id', variantId).maybeSingle();
            if (data) {
                if (data.last_verified) data.last_verified = new Date(data.last_verified).toISOString().split('T')[0];
                setProfile(data);
            } else {
                setProfile({ variant_id: variantId });
            }
            setLoading(false);
        };
        if (variantId) fetchProfile();
    }, [variantId]);

    const save = async () => {
        onStatus?.('saving');
        const payload: any = { ...latest.current, variant_id: variantId };
        if (!payload.id) delete payload.id;
        const { error } = await supabase.from('emulation_profiles').upsert(payload, { onConflict: 'variant_id' });
        if (error) onStatus?.('error', `Emulation: ${error.message}`);
        else { dirty.current = false; onStatus?.('saved'); }
    };

    const handleChange = (key: string, value: string) => {
        setProfile(prev => {
            const next = { ...prev, [key]: value };
            latest.current = next;
            return next;
        });
        dirty.current = true;
        onStatus?.('dirty');
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(save, 900);
    };

    // Save anything pending when the section closes or the variant changes.
    useEffect(() => () => {
        if (timer.current) clearTimeout(timer.current);
        if (dirty.current) void save();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (loading) return <p className="text-ds-label font-normal text-fg-muted">Loading grades…</p>;

    return (
        <div className="space-y-6">
            {SYSTEM_TIERS.map((tier) => (
                <div key={tier.title}>
                    <p className="text-ds-caption text-fg-muted border-b border-line pb-1 mb-3">{tierTitle(tier.title)}</p>
                    <div className={`grid gap-x-5 gap-y-3 ${narrow ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'}`}>
                        {tier.systems.map((sys) => {
                            const current = (profile as any)[sys.key] || 'N/A';
                            return (
                                <label key={sys.key} className="flex items-center justify-between gap-3">
                                    <span className="text-ds-label font-normal text-fg-secondary">{adminLabel(sys.key, sys.label)}</span>
                                    <select
                                        value={current}
                                        onChange={(e) => handleChange(sys.key, e.target.value)}
                                        className={`${adminInputClass} w-36 shrink-0 ${ratingTone(current)}`}
                                    >
                                        {RATINGS.map(r => <option key={r} value={r}>{r === 'N/A' ? 'Not graded' : r}</option>)}
                                    </select>
                                </label>
                            );
                        })}
                    </div>
                </div>
            ))}

            <div>
                <label className={adminLabelClass} htmlFor={`emu-notes-${variantId}`}>Notes</label>
                <textarea
                    id={`emu-notes-${variantId}`}
                    className={adminTextareaClass}
                    placeholder="Performance notes"
                    value={profile.summary_text || ''}
                    onChange={(e) => handleChange('summary_text', e.target.value)}
                />
            </div>

            <div className={`grid gap-5 ${narrow ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                <div>
                    <label className={adminLabelClass} htmlFor={`emu-src-${variantId}`}>Source</label>
                    <input
                        id={`emu-src-${variantId}`}
                        type="text"
                        className={adminInputClass}
                        placeholder="e.g. Retro Dodo review, self-tested"
                        value={profile.source || ''}
                        onChange={(e) => handleChange('source', e.target.value)}
                    />
                </div>
                <div>
                    <label className={adminLabelClass} htmlFor={`emu-date-${variantId}`}>Last checked</label>
                    <input
                        id={`emu-date-${variantId}`}
                        type="date"
                        className={adminInputClass}
                        value={profile.last_verified instanceof Date ? profile.last_verified.toISOString().split('T')[0] : (profile.last_verified || '')}
                        onChange={(e) => handleChange('last_verified', e.target.value)}
                    />
                </div>
            </div>
        </div>
    );
};
