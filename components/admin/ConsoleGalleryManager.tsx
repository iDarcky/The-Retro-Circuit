'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { Trash2 } from 'lucide-react';
import { type ConsoleImage, fetchConsoleImagesAdmin, addConsoleImage, deleteConsoleImage } from '../../app/actions/images';
import { ImageField } from './kit/ImageField';
import { SelectControl, noAutofill } from './kit/fields';

const KINDS = [
    { value: 'front', label: 'Front' }, { value: 'back', label: 'Back' }, { value: 'side', label: 'Side' },
    { value: 'ports', label: 'Ports' }, { value: 'in_hand', label: 'In hand' }, { value: 'screen', label: 'Screen' },
    { value: 'detail', label: 'Detail' }, { value: 'other', label: 'Other' },
];
const kindLabel = (k: string | null) => KINDS.find(x => x.value === k)?.label ?? 'Other';

/**
 * Extra photos for one console (console_images). The main photo lives on the console row
 * and is edited beside this. Adding a photo saves it straight away; alt text and kind can
 * be set before or after.
 */
export default function ConsoleGalleryManager({ consoleId }: { consoleId: string }) {
    const [images, setImages] = useState<ConsoleImage[]>([]);
    const [alt, setAlt] = useState('');
    const [kind, setKind] = useState('front');
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const reload = useCallback(() => { fetchConsoleImagesAdmin(consoleId).then(setImages); }, [consoleId]);
    useEffect(() => { reload(); }, [reload]);

    const add = (url: string | null) => {
        if (!url) return;
        setError(null);
        startTransition(async () => {
            const res = await addConsoleImage(consoleId, url, alt.trim(), kind);
            if (!res.success) { setError(res.message || 'Could not add the photo'); return; }
            setAlt('');
            reload();
        });
    };
    const remove = (img: ConsoleImage) => {
        if (!window.confirm('Remove this photo from the gallery?')) return;
        startTransition(async () => {
            const res = await deleteConsoleImage(img.id);
            if (!res.success) { setError(res.message || 'Could not remove the photo'); return; }
            reload();
        });
    };

    return (
        <div className="col-span-full space-y-4">
            {images.length > 0 && (
                <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 pl-px pt-px">
                    {images.map(img => (
                        <li key={img.id} className="-ml-px -mt-px border border-line bg-surface-page">
                            <div className="aspect-[4/3] flex items-center justify-center p-2">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={img.url} alt={img.alt_text || ''} className="max-w-full max-h-full object-contain" />
                            </div>
                            <div className="flex items-center gap-2 px-2.5 h-9 border-t border-line">
                                <span className="text-ds-caption text-fg-secondary shrink-0">{kindLabel(img.kind)}</span>
                                <span className={`text-ds-caption truncate ${img.alt_text ? 'text-fg-muted' : 'text-status-warning'}`} title={img.alt_text || ''}>
                                    {img.alt_text || 'No alt text'}
                                </span>
                                <button type="button" onClick={() => remove(img)} disabled={pending} aria-label="Remove photo"
                                    className="ml-auto shrink-0 text-fg-muted hover:text-status-error disabled:opacity-40">
                                    <Trash2 size={14} strokeWidth={1.5} />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_160px]">
                <input type="search" {...noAutofill} value={alt} onChange={(e) => setAlt(e.target.value)} aria-label="Alt text for the next photo"
                    placeholder="Alt text for the next photo, e.g. Retroid Pocket 5 from the back"
                    className="h-10 w-full min-w-0 bg-surface-raised border border-line px-3 text-ds-body text-fg placeholder:text-fg-muted hover:border-line-strong focus:outline-none focus:border-fg-secondary" />
                <SelectControl value={kind} onCommit={(v) => setKind(v || 'front')} options={KINDS} clearable={false} ariaLabel="Kind of shot" />
            </div>
            <ImageField label={pending ? 'Adding…' : 'Add a gallery photo'} value={null} onCommit={add}
                hint="Alt text is what ranks in image search, so describe the shot." />
            {error && <p className="text-ds-caption text-status-error">{error}</p>}
        </div>
    );
}
