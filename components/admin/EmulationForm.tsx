'use client';
import { useState, useEffect, useRef, type FC } from 'react';
import { supabase } from '../../lib/supabase/client';
import { EmulationProfile } from '../../lib/types';
import { SYSTEM_TIERS } from '../../lib/config/emulation';
import { type SaveState } from './shell/ui';
import { SelectControl, TextArea, TextInput } from './kit/fields';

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

const ratingDot = (rating?: string) => {
    switch (rating) {
        case 'Perfect': return 'bg-emerald-400';
        case 'Great': return 'bg-sky-400';
        case 'Playable': return 'bg-yellow-300';
        case 'Struggles': return 'bg-orange-400';
        case 'Unplayable': return 'bg-rose-400';
        default: return 'bg-surface-raised border border-line-strong';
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
        if (payload.last_verified === '') payload.last_verified = null;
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
                    <p className="text-ds-label font-semibold text-fg border-b border-line pb-1.5 mb-3">{tierTitle(tier.title)}</p>
                    <div className={`grid gap-x-6 gap-y-2.5 ${narrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'}`}>
                        {tier.systems.map((sys) => {
                            const current = (profile as any)[sys.key] || 'N/A';
                            return (
                                <div key={sys.key} className="flex items-center justify-between gap-3 min-w-0">
                                    <span className="flex items-center gap-2 min-w-0 text-ds-label font-normal text-fg-secondary">
                                        <span className={`w-2 h-2 shrink-0 rounded-full ${ratingDot(current)}`} aria-hidden="true" />
                                        <span className="truncate">{adminLabel(sys.key, sys.label)}</span>
                                    </span>
                                    <SelectControl className="w-36 shrink-0" ariaLabel={adminLabel(sys.key, sys.label)} clearable={false}
                                        value={current} onCommit={(v) => handleChange(sys.key, v || 'N/A')}
                                        options={RATINGS.map(r => ({ value: r, label: r === 'N/A' ? 'Not graded' : r }))} />
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}

            <div className={`grid gap-x-6 gap-y-5 ${narrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                <TextArea label="Notes" value={profile.summary_text || ''} onCommit={(v) => handleChange('summary_text', v ?? '')}
                    placeholder="Performance notes" rows={3} />
                <TextInput label="Source" value={profile.source || ''} onCommit={(v) => handleChange('source', v ?? '')}
                    placeholder="e.g. Retro Dodo review, self-tested" />
                <TextInput label="Last checked" value={(profile.last_verified as any) || ''} placeholder="YYYY-MM-DD"
                    onCommit={(v) => handleChange('last_verified', v ?? '')}
                    hint="The day the grades were last checked." />
            </div>
        </div>
    );
};
