/* Share images, drawn in the browser on a <canvas>.
 *
 * Why the browser and not Satori (lib/og): about a third of console photos are WebP,
 * which Satori cannot decode, and drawing on the visitor's device costs no server time.
 * The Finder results card uses this today; the console and VS share cards are meant to
 * be built from the same pieces: a frame (colour bar, brand, footer), text helpers,
 * photos and Bit, and shareImage() to hand the PNG to the phone's share sheet.
 *
 * Every drawing helper works in CSS pixels on a canvas made by createCanvas(), which
 * is already scaled, so card code never thinks about device pixels. */

import { BIT_PATHS, BIT_COLORS } from '../../components/brand/Bit';

/** Design system colours (app/globals.css), as hex for canvas. */
export const SHARE = {
    page: '#0a0a0c',
    card: '#111114',
    raised: '#17171b',
    line: '#2a2a2e',
    lineStrong: '#45454a',
    fg: '#f4f4f5',
    fgSecondary: '#a1a1aa',
    fgMuted: '#71717a',
    violet: '#8b5cf6',
    violetDeep: '#7c3aed',
} as const;

/** The six signal colours, in footer bar order. */
export const RAINBOW = ['#8b5cf6', '#22d3ee', '#facc15', '#34d399', '#fb923c', '#f472b6'];

export type Ctx = CanvasRenderingContext2D;

/** The page's own fonts (next/font), read from the CSS variables on <body>. */
export function fonts() {
    const css = getComputedStyle(document.body);
    const pick = (v: string, fallback: string) => (css.getPropertyValue(v).trim() || fallback);
    return {
        pixel: pick('--font-press-start', 'monospace'),
        sans: pick('--font-sans', 'system-ui, sans-serif'),
        mono: pick('--font-mono', 'ui-monospace, monospace'),
    };
}

export function createCanvas(width: number, height: number, scale = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.textBaseline = 'alphabetic';
    return { canvas, ctx };
}

/** Wait for the web fonts a card uses, so the first render is not in a fallback face. */
export async function fontsReady(families: string[]) {
    try {
        await Promise.all(families.map((f) => document.fonts.load(`32px ${f}`)));
        await document.fonts.ready;
    } catch { /* draw with whatever is there */ }
}

/** Load a photo for drawing. Resolves null rather than failing the whole card. */
export function loadImage(src: string | null | undefined, timeoutMs = 6000): Promise<HTMLImageElement | null> {
    if (!src) return Promise.resolve(null);
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous'; // keeps the canvas exportable
        const t = setTimeout(() => resolve(null), timeoutMs);
        img.onload = () => { clearTimeout(t); resolve(img); };
        img.onerror = () => { clearTimeout(t); resolve(null); };
        img.src = src;
    });
}

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
}

/** 1px border drawn inside the box, like border border-line. */
export function strokeRect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(x + width / 2, y + width / 2, w - width, h - width);
}

/** The faint dot grid used behind the VS halves and the Finder winner. */
export function dotGrid(ctx: Ctx, x: number, y: number, w: number, h: number, color = 'rgba(255,255,255,0.16)', gap = 22, size = 2) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = color;
    for (let yy = y + gap / 2; yy < y + h; yy += gap)
        for (let xx = x + gap / 2; xx < x + w; xx += gap) ctx.fillRect(xx, yy, size, size);
    ctx.restore();
}

/** Draw a photo scaled to fit inside the box, centred. */
export function drawContain(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
    const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** Draw pixel art scaled to fit the box, centred, with hard square pixels: a whole-number
 *  zoom when it is smaller than the box, and no smoothing either way. */
export function drawPixelArt(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
    const fit = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const s = fit >= 1 ? Math.floor(fit) : fit;
    const dw = Math.round(img.naturalWidth * s), dh = Math.round(img.naturalHeight * s);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x + (w - dw) / 2), Math.round(y + (h - dh) / 2), dw, dh);
    ctx.restore();
}

export function text(ctx: Ctx, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left') {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
    ctx.textAlign = 'left';
}

/** Shrink the font size until the line fits, for names that run long. */
export function fitText(ctx: Ctx, s: string, x: number, y: number, maxW: number, size: number, minSize: number, family: string, weight: number, color: string) {
    let sz = size;
    ctx.font = `${weight} ${sz}px ${family}`;
    while (sz > minSize && ctx.measureText(s).width > maxW) {
        sz -= 2;
        ctx.font = `${weight} ${sz}px ${family}`;
    }
    let out = s;
    while (out.length > 1 && ctx.measureText(out).width > maxW) out = out.slice(0, -2) + '…';
    ctx.fillStyle = color;
    ctx.fillText(out, x, y);
    return sz;
}

/** Wrap text into lines no wider than maxW; returns the y below the last line. */
export function wrapText(ctx: Ctx, s: string, x: number, y: number, maxW: number, lineH: number, font: string, color: string, maxLines = 3) {
    ctx.font = font;
    ctx.fillStyle = color;
    const words = s.split(/\s+/);
    let line = '';
    let lines = 0;
    for (let i = 0; i < words.length; i++) {
        const test = line ? `${line} ${words[i]}` : words[i];
        if (ctx.measureText(test).width > maxW && line) {
            if (lines === maxLines - 1) { ctx.fillText(line + '…', x, y); return y + lineH; }
            ctx.fillText(line, x, y);
            y += lineH; lines++;
            line = words[i];
        } else line = test;
    }
    if (line) { ctx.fillText(line, x, y); y += lineH; }
    return y;
}

/** A small filled label, like the "Best match" tag. Returns its width. */
export function tag(ctx: Ctx, s: string, x: number, y: number, font: string, bg: string, fg: string, padX = 12, h = 34) {
    ctx.font = font;
    const w = ctx.measureText(s).width + padX * 2;
    rect(ctx, x, y, w, h, bg);
    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x + padX, y + h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    return w;
}

/** The six-colour bar from the footer. */
export function rainbowBar(ctx: Ctx, x: number, y: number, w: number, h: number) {
    const seg = w / RAINBOW.length;
    RAINBOW.forEach((c, i) => rect(ctx, x + i * seg, y, Math.ceil(seg), h, c));
}

/** The site's mark, as in the header: four face buttons, the name, then "_" in the page colour. */
export function brandMark(ctx: Ctx, x: number, y: number, pixelFamily: string, size = 22, accent: string = SHARE.violet) {
    const s = Math.round(size * 0.4), g = Math.max(2, Math.round(size / 11));
    const top = y - size + Math.round((size - (3 * s + 2 * g)) / 2);
    rect(ctx, x + s + g, top, s, s, '#8b5cf6');
    rect(ctx, x, top + s + g, s, s, '#22d3ee');
    rect(ctx, x + 2 * (s + g), top + s + g, s, s, '#ef4444');
    rect(ctx, x + s + g, top + 2 * (s + g), s, s, '#fb923c');
    const tx = x + 3 * s + 2 * g + Math.round(size * 0.6);
    text(ctx, 'RETRO CIRCUIT', tx, y, `${size}px ${pixelFamily}`, SHARE.fg);
    ctx.font = `${size}px ${pixelFamily}`;
    text(ctx, '_', tx + ctx.measureText('RETRO CIRCUIT').width, y, `${size}px ${pixelFamily}`, accent);
}

/** Bit, the mascot, from the same traced paths as the site's SVG. `h` is the height. */
export function drawBit(ctx: Ctx, x: number, y: number, h: number) {
    const s = h / 730; // viewBox 130 180 840 730
    ctx.save();
    ctx.translate(x - 130 * s, y - 180 * s);
    ctx.scale(s, s);
    const fill = (d: string, c: string) => { ctx.fillStyle = c; ctx.fill(new Path2D(d), 'evenodd'); };
    fill(BIT_PATHS.wave, BIT_COLORS.pink);
    fill('M332,206 L294,218 Q268,230 268,264 L268,710 Q268,736 294,736 L698,736 Q730,736 730,700 L730,238 Q730,204 698,204 Z', BIT_COLORS.dark);
    fill(BIT_PATHS.cyan, BIT_COLORS.cyan);
    fill(BIT_PATHS.mid, BIT_COLORS.mid);
    fill(BIT_PATHS.left, BIT_COLORS.pink);
    fill(BIT_PATHS.legs, BIT_COLORS.pink);
    ctx.restore();
}

export function toBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
    return new Promise((resolve) => {
        try { canvas.toBlob((b) => resolve(b), 'image/png'); } catch { resolve(null); }
    });
}

/**
 * Hand the image to the system share sheet where the browser can share files (phones,
 * Safari, Edge), otherwise download it. Returns what happened so the UI can say so.
 */
export async function shareImage(blob: Blob, filename: string, meta: { title: string; text?: string; url?: string }): Promise<'shared' | 'downloaded' | 'cancelled'> {
    const file = new File([blob], filename, { type: 'image/png' });
    const data: ShareData = { files: [file], title: meta.title, text: meta.url ? `${meta.text ?? ''} ${meta.url}`.trim() : meta.text };
    if (typeof navigator !== 'undefined' && navigator.canShare?.(data)) {
        try {
            await navigator.share(data);
            return 'shared';
        } catch (e) {
            if ((e as Error)?.name === 'AbortError') return 'cancelled';
            // fall through to download
        }
    }
    downloadBlob(blob, filename);
    return 'downloaded';
}

export function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}
