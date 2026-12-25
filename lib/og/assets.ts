import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PhotoMeta } from '../images/photo-meta';

/* Fonts and photos for the link preview cards (Satori, via next/og).
 *
 * Fonts: Satori needs TTF/OTF/WOFF (not WOFF2), so the site's three faces live as WOFF
 * files in assets/og-fonts (both OFL). next.config.mjs traces that folder into the
 * functions that render cards on demand (VS pairs outside the prebuilt set).
 *
 * Photos: Satori cannot decode WebP, and about a third of console photos are WebP. Each
 * photo is fetched once, shrunk and re-encoded to PNG with sharp, and handed over as a
 * data URL, so every photo works whatever format it was uploaded in.
 *
 * sharp is imported lazily, inside the try. Next loads this file just to read the card's
 * size and alt text when it builds a console page's metadata, so a top-level import meant
 * that if sharp's native library failed to load on Vercel, the whole console page threw a
 * 500 (this is what broke a newly added console that was not prerendered at build time).
 * Now a sharp failure only costs the card its photo, and only when the photo is WebP. */

const FONT_DIR = join(process.cwd(), 'assets', 'og-fonts');

type Weight = 400 | 600 | 700;
export type OgFont = { name: string; data: ArrayBuffer; weight: Weight; style: 'normal' };

let fontsPromise: Promise<OgFont[]> | null = null;

export function ogFonts(): Promise<OgFont[]> {
    if (!fontsPromise) {
        const load = async (file: string, name: string, weight: Weight): Promise<OgFont> => {
            const buf = await readFile(join(FONT_DIR, file));
            return { name, weight, style: 'normal', data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer };
        };
        fontsPromise = Promise.all([
            load('press-start-2p-latin-400-normal.woff', 'Pixel', 400),
            load('geist-sans-latin-400-normal.woff', 'Geist', 400),
            load('geist-sans-latin-600-normal.woff', 'Geist', 600),
            load('geist-sans-latin-700-normal.woff', 'Geist', 700),
            load('geist-mono-latin-400-normal.woff', 'GeistMono', 400),
        ]).catch((e) => { fontsPromise = null; throw e; });
    }
    return fontsPromise;
}

/** Fetch the console's pixel-art image and return it as a PNG data URL sized to fit the
 *  card's box, or null.
 *
 *  The cards use the pixel-art cover (consoles.image_url / the variant's image), not the
 *  gallery photos (owner, 2026-12-01). Pixel art is scaled with nearest-neighbour so it
 *  stays crisp: small sprites grow by a whole-number factor, big ones shrink to fit. The
 *  card then draws it at about 1:1, so Satori adds no blur of its own. */
export interface OgImage { src: string; width: number; height: number }

export async function ogPhoto(url: string | null | undefined, box: { width: number; height: number } = { width: 640, height: 640 }): Promise<OgImage | null> {
    if (!url) return null;
    try {
        let input: Buffer;
        if (url.startsWith('http')) {
            const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
            if (!res.ok) return null;
            input = Buffer.from(await res.arrayBuffer());
        } else {
            // A site-relative path is a file in public/.
            input = await readFile(join(process.cwd(), 'public', url.replace(/^\/+/, '').split('?')[0]));
        }
        try {
            const sharp = (await import('sharp')).default;
            const img = sharp(input);
            const { width: w = 0, height: h = 0 } = await img.metadata();
            const fit = Math.min(box.width / (w || 1), box.height / (h || 1));
            // Grow by a whole number (2x, 3x...) so every pixel stays a square; shrink to fit.
            const k = fit >= 1 ? Math.floor(fit) : fit;
            const width = Math.max(1, Math.round(w * k)), height = Math.max(1, Math.round(h * k));
            const png = await img.resize({ width, height, fit: 'fill', kernel: 'nearest' }).png().toBuffer();
            return { src: `data:image/png;base64,${png.toString('base64')}`, width, height };
        } catch {
            // No sharp at runtime: Satori can still draw PNG and JPEG as they are.
            const mime = sniffImage(input);
            return mime ? { src: `data:${mime};base64,${input.toString('base64')}`, ...box } : null;
        }
    } catch {
        return null;
    }
}

/** A handheld's real photo for the profile card, cut to the handheld itself. Only see-through
 *  photos: a white square or a whole scene looks wrong standing on the ledge, so those are left out. */
export async function ogShelfPhoto(photo: { url: string; meta: PhotoMeta | null } | null, box: { width: number; height: number }): Promise<OgImage | null> {
    // `src` is a file of the site itself, which the card can't read: the photo at `url` still has its background.
    if (!photo?.meta || photo.meta.backdrop !== 'clear' || photo.meta.src) return null;
    try {
        const res = await fetch(photo.url, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) return null;
        const sharp = (await import('sharp')).default;
        const img = sharp(Buffer.from(await res.arrayBuffer()));
        const { width: w = 0, height: h = 0 } = await img.metadata();
        const { crop, ratio } = photo.meta;
        const left = Math.round(crop.x * w), top = Math.round(crop.y * h);
        const cut = { left, top, width: Math.min(w - left, Math.round(crop.w * w)), height: Math.min(h - top, Math.round(crop.h * h)) };
        const width = Math.round(Math.min(box.width, box.height * ratio)), height = Math.round(width / ratio);
        const png = await img.extract(cut).resize({ width, height, fit: 'fill' }).png().toBuffer();
        return { src: `data:image/png;base64,${png.toString('base64')}`, width, height };
    } catch {
        return null;
    }
}

/** PNG or JPEG by magic bytes; anything else (WebP, AVIF...) Satori cannot draw. */
function sniffImage(buf: Buffer): 'image/png' | 'image/jpeg' | null {
    if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
    if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    return null;
}
