'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Manufacturer } from '../../lib/types';
import { addConsole } from '../../app/actions/consoles';
import { addConsoleVariant } from '../../app/actions/variants';
import { FORM_FACTORS } from './ConsoleDetailsEditor';
import { SelectControl, noAutofill } from './kit/fields';
import { adminInputClass, adminLabelClass, adminNoteClass, adminErrorClass, mainBtn, outlineBtn } from './shell/ui';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

/**
 * A new console starts with three things: name, brand, form factor. It is created as a
 * draft with one empty "Standard" variant, and the editor opens on it, so everything else
 * is filled in the same place as on an existing console.
 */
export default function NewConsoleDialog({ manufacturers, onClose }: { manufacturers: Manufacturer[]; onClose: () => void }) {
    const router = useRouter();
    const [name, setName] = useState('');
    const [brand, setBrand] = useState('');
    const [formFactor, setFormFactor] = useState('Horizontal');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const nameRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        nameRef.current?.focus();
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);

    const create = async (e: React.FormEvent) => {
        e.preventDefault();
        const slug = slugify(name);
        if (!name.trim() || !slug) { setError('Give it a name.'); return; }
        if (!brand) { setError('Pick a brand.'); return; }
        setBusy(true);
        setError(null);
        const res = await addConsole({
            name: name.trim(), slug, manufacturer_id: brand, form_factor: formFactor,
            status: 'draft', release_status: 'released', device_category: 'emulation', has_cartridge_slot: false,
        } as any);
        if (!res.success || !res.id) {
            setBusy(false);
            setError(/duplicate|unique/i.test(res.message || '') ? `A console at /consoles/${slug} already exists.` : (res.message || 'Could not create it.'));
            return;
        }
        await addConsoleVariant({ console_id: res.id, variant_name: 'Standard', is_default: true } as any);
        router.push(`/admin/consoles/${slug}`);
    };

    const sorted = [...manufacturers].sort((a, b) => a.name.localeCompare(b.name));

    return (
        <div className="fixed inset-0 z-[70] flex items-start justify-center bg-surface-page/90 p-4 pt-[12vh]" onClick={onClose}>
            <form role="dialog" aria-modal="true" aria-labelledby="new-console-title" onSubmit={create} autoComplete="off" data-form-type="other"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[480px] bg-surface-card border border-line-strong p-5 space-y-4">
                <h2 id="new-console-title" className="font-pixel text-[14px] text-fg">New console</h2>
                <div>
                    <span id="nc-name-label" className={adminLabelClass}>Name</span>
                    <input id="nc-name" aria-labelledby="nc-name-label" ref={nameRef} className={adminInputClass} value={name} type="search" {...noAutofill}
                        onChange={(e) => setName(e.target.value)} placeholder="e.g. RG35XX Pro" />
                    {name && <p className={`${adminNoteClass} font-mono`}>/consoles/{slugify(name)}</p>}
                </div>
                <div>
                    <label className={adminLabelClass} htmlFor="nc-brand">Brand</label>
                    <SelectControl id="nc-brand" value={brand || null} onCommit={(v) => setBrand(v ?? '')} clearable={false}
                        placeholder="Pick a brand" options={sorted.map(m => ({ value: m.id, label: m.name }))} />
                </div>
                <div>
                    <label className={adminLabelClass} htmlFor="nc-ff">Form factor</label>
                    <SelectControl id="nc-ff" value={formFactor} onCommit={(v) => setFormFactor(v ?? FORM_FACTORS[0])} clearable={false} options={FORM_FACTORS} />
                </div>
                {error && <p className={adminErrorClass}>{error}</p>}
                <div className="flex gap-2 pt-1">
                    <button type="submit" className={mainBtn} disabled={busy}>{busy ? 'Creating…' : 'Create draft and open'}</button>
                    <button type="button" className={outlineBtn} onClick={onClose}>Cancel</button>
                </div>
                <p className={adminNoteClass}>Starts as a draft with one empty variant. Nothing is public until you publish.</p>
            </form>
        </div>
    );
}
