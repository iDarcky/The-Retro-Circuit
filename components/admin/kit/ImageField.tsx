'use client';

import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { ImagePlus, Trash2, Link2 } from 'lucide-react';
import { supabase } from '../../../lib/supabase/client';
import { resizeImageFile } from '../../../lib/image-resize';
import { Field, noAutofill } from './fields';

/** Shrinks the file (stored bytes are served as-is) and uploads it to hardware-images. */
export async function uploadImage(file: File): Promise<string> {
    const { file: optimized } = await resizeImageFile(file);
    const ext = optimized.name.split('.').pop();
    const name = `public/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('hardware-images')
        .upload(name, optimized, { cacheControl: '31536000', upsert: false, contentType: optimized.type });
    if (error) throw error;
    return supabase.storage.from('hardware-images').getPublicUrl(name).data.publicUrl;
}

/**
 * A photo: drop a file, click to pick one, or paste a link. Shows the picture on a
 * checkerboard so transparent PNGs read correctly. Commits the URL at once.
 */
export function ImageField({ label, value, onCommit, hint, wide = true, aspect = 'aspect-[4/3]' }: {
    label: string; value: string | null | undefined; onCommit: (url: string | null) => void;
    hint?: ReactNode; wide?: boolean; aspect?: string;
}) {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [drag, setDrag] = useState(false);
    const [err, setErr] = useState<string | null>(null);
    const [pasting, setPasting] = useState(false);
    const [link, setLink] = useState('');

    const take = async (file?: File) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) { setErr('That is not an image.'); return; }
        setErr(null); setBusy(true);
        try { onCommit(await uploadImage(file)); }
        catch (e: any) { setErr(`Upload failed: ${e.message}`); }
        finally { setBusy(false); if (input.current) input.current.value = ''; }
    };
    const onDrop = (e: DragEvent) => { e.preventDefault(); setDrag(false); void take(e.dataTransfer.files?.[0]); };

    return (
        <Field label={label} hint={hint} error={err} wide={wide}
            aside={!value && (
                <button type="button" onClick={() => setPasting(p => !p)} className="inline-flex items-center gap-1 hover:text-fg">
                    <Link2 size={12} /> Paste a link instead
                </button>
            )}>
            {value ? (
                <div className="flex gap-4 items-start">
                    <div className={`relative w-56 max-w-full ${aspect} border border-line bg-[conic-gradient(#17171b_25%,#111114_0_50%,#17171b_0_75%,#111114_0)] bg-[length:16px_16px] flex items-center justify-center`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={value} alt="" className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="flex flex-col gap-2 min-w-0">
                        <button type="button" onClick={() => input.current?.click()} disabled={busy}
                            className="inline-flex items-center gap-2 h-9 px-3 border border-line text-ds-label font-normal text-fg hover:border-fg-muted">
                            <ImagePlus size={14} /> {busy ? 'Uploading…' : 'Replace'}
                        </button>
                        <button type="button" onClick={() => onCommit(null)}
                            className="inline-flex items-center gap-2 h-9 px-3 border border-line text-ds-label font-normal text-fg-secondary hover:text-status-error hover:border-status-error">
                            <Trash2 size={14} /> Remove
                        </button>
                        <a href={value} target="_blank" rel="noreferrer" className="text-ds-caption text-fg-muted hover:text-fg truncate max-w-[16rem]">Open full size</a>
                    </div>
                </div>
            ) : pasting ? (
                <div className="flex gap-2">
                    <input type="search" {...noAutofill} autoFocus value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…"
                        className="h-10 flex-1 min-w-0 bg-surface-raised border border-line px-3 text-ds-body text-fg placeholder:text-fg-muted focus:outline-none focus:border-fg-secondary"
                        onKeyDown={(e) => { if (e.key === 'Enter' && link.trim()) { onCommit(link.trim()); setLink(''); setPasting(false); } }} />
                    <button type="button" disabled={!link.trim()} onClick={() => { onCommit(link.trim()); setLink(''); setPasting(false); }}
                        className="h-10 px-4 border border-line text-ds-label text-fg hover:border-fg-muted disabled:opacity-40">Use link</button>
                </div>
            ) : (
                <div role="button" tabIndex={0}
                    onClick={() => input.current?.click()}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click(); } }}
                    onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={onDrop}
                    className={`h-28 border border-dashed flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors ${drag ? 'border-fg bg-surface-raised' : 'border-line-strong hover:border-fg-muted hover:bg-surface-raised'}`}>
                    <ImagePlus size={20} strokeWidth={1.5} className="text-fg-muted" />
                    <span className="text-ds-label font-normal text-fg-secondary">{busy ? 'Uploading…' : 'Drop a photo here or click to choose'}</span>
                    <span className="text-ds-caption text-fg-muted">PNG with a clear background works best</span>
                </div>
            )}
            <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => void take(e.target.files?.[0])} />
        </Field>
    );
}
