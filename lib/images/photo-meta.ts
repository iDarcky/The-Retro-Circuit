/* What a console photo looks like, worked out once on the server.
 *
 * Photos arrive in every shape: tight cut-outs, a small handheld in the middle of a big
 * empty square, white studio squares, whole scenes. The console page puts them on a coloured
 * top area, so it needs to know, before the browser has the file:
 *   - how big the picture is, so the page does not jump when it loads
 *   - where the handheld sits, so empty margins are not shown (`crop`, in shares of the file)
 *   - what is behind it: `clear` (see-through), `white` (blended into the top area) or
 *     `scene` (shown as it is)
 *
 * sharp is imported lazily and every failure returns null, so a slow or odd file only costs
 * the page these extras (see lib/og/assets.ts for why). */

import cutouts from './cutouts.json';

export interface PhotoMeta {
    /** Our own copy with the white background cut out (public/cutouts), shown in place of the photo.
     *  Listed by photo address in cutouts.json, so a newly uploaded photo is simply used as it is. */
    src?: string;
    /** Width divided by height of the part that is shown. */
    ratio: number;
    crop: { x: number; y: number; w: number; h: number };
    backdrop: 'clear' | 'white' | 'scene';
    /** Width in pixels of the part that is shown, so small pictures are not blown up. */
    width: number;
}

const SAMPLE = 240;
const WHOLE = { x: 0, y: 0, w: 1, h: 1 };

const seen = new Map<string, Promise<PhotoMeta | null>>();

/** Reads one photo. The answer is kept for the length of the build or function. */
export function photoMeta(url: string | null | undefined): Promise<PhotoMeta | null> {
    if (!url || !/^https:\/\//.test(url)) return Promise.resolve(null);
    const cut = (cutouts as Record<string, { src: string; width: number; height: number }>)[url];
    if (cut) return Promise.resolve({ src: cut.src, ratio: cut.width / cut.height, crop: WHOLE, backdrop: 'clear', width: cut.width });
    let hit = seen.get(url);
    if (!hit) {
        hit = read(url).catch(() => null);
        seen.set(url, hit);
        // A failed read is tried again next time instead of being remembered.
        hit.then((m) => { if (!m) seen.delete(url); });
    }
    return hit;
}

async function read(url: string): Promise<PhotoMeta | null> {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const file = Buffer.from(await res.arrayBuffer());
    const sharp = (await import('sharp')).default;
    const { width = 0, height = 0 } = await sharp(file).metadata();
    if (!width || !height) return null;
    const { data, info } = await sharp(file)
        .resize({ width: SAMPLE, height: SAMPLE, fit: 'inside', withoutEnlargement: true })
        .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return describe(data, info.width, info.height, width, height);
}

/** The same answer from raw RGBA pixels. */
export function describe(px: Uint8Array, w: number, h: number, width: number, height: number): PhotoMeta {
    const at = (x: number, y: number) => (y * w + x) * 4;
    const isClear = (i: number) => px[i + 3] < 20;
    const isWhite = (i: number) => px[i] > 244 && px[i + 1] > 244 && px[i + 2] > 244;

    // The outer edge tells what is behind the handheld.
    let edge = 0, clear = 0, white = 0;
    const look = (i: number) => { edge++; if (isClear(i)) clear++; else if (isWhite(i)) white++; };
    for (let x = 0; x < w; x++) { look(at(x, 0)); look(at(x, h - 1)); }
    for (let y = 1; y < h - 1; y++) { look(at(0, y)); look(at(w - 1, y)); }
    let anyClear = clear > 0;
    for (let i = 0; !anyClear && i < px.length; i += 4) anyClear = isClear(i);

    const backdrop = clear / edge > 0.5 || (anyClear && white / edge < 0.5) ? 'clear' : white / edge > 0.75 ? 'white' : 'scene';
    if (backdrop === 'scene') return { ratio: width / height, crop: WHOLE, backdrop, width };

    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = at(x, y);
            if (isClear(i) || (backdrop === 'white' && isWhite(i))) continue;
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
        }
    }
    if (x1 < x0) return { ratio: width / height, crop: WHOLE, backdrop, width };

    // One sample of air on each side, so a soft edge is never cut.
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1);
    const round = (n: number) => Math.round(n * 10000) / 10000;
    const crop = { x: round(x0 / w), y: round(y0 / h), w: round((x1 - x0 + 1) / w), h: round((y1 - y0 + 1) / h) };
    return { ratio: round((crop.w * width) / (crop.h * height)), crop, backdrop, width: Math.round(crop.w * width) };
}
