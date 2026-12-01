import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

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

/** Fetch a photo and return it as a PNG data URL no bigger than `max` px, or null. */
export async function ogPhoto(url: string | null | undefined, max = 640): Promise<string | null> {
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
            const png = await sharp(input).resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true }).png().toBuffer();
            return `data:image/png;base64,${png.toString('base64')}`;
        } catch {
            // No sharp at runtime: Satori can still draw PNG and JPEG as they are.
            const mime = sniffImage(input);
            return mime ? `data:${mime};base64,${input.toString('base64')}` : null;
        }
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
