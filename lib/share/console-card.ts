/* The console page share image: the photo on the Vault's cyan panel, name, price,
 * Circuit Score and the six key specs. 1080 x 1350 (4:5), the size that fills a phone
 * feed without cropping, like the Finder card. Drawn with the shared kit in ./canvas. */

import {
    SHARE, fonts, fontsReady, createCanvas, loadImage, rect, strokeRect, dotGrid, drawPixelArt,
    text, fitText, tag, rainbowBar, brandMark, drawBit,
} from './canvas';

export interface ConsoleCardData {
    name: string;
    brand?: string | null;
    /** "Emulation · Horizontal · 2025" */
    meta?: string | null;
    price?: number | null;
    /** Configuration name when it is not the default, e.g. "8 GB + 128 GB". */
    config?: string | null;
    score?: { score: number; parts: { reach: number; polish: number; feel: number } } | null;
    image?: string | null;
    /** [label, value, sub] like the page's key specs. */
    specs: [string, string | null, string | null][];
    /** Path shown in the footer, e.g. "/consoles/retroid-pocket-5". */
    path: string;
}

export const CONSOLE_CARD = { width: 1080, height: 1350 };
const CYAN = '#22d3ee', CYAN_DEEP = '#0e7490';
/** Top line colour of each key spec, as on the page. */
const SPEC_ACCENT: Record<string, string> = {
    Chip: '#8b5cf6', Screen: '#22d3ee', Resolution: '#22d3ee', Memory: '#60a5fa', Battery: '#34d399', Weight: '#f472b6',
};

export async function renderConsoleCard(d: ConsoleCardData, scale = 1): Promise<HTMLCanvasElement> {
    const F = fonts();
    await fontsReady([F.pixel, F.sans, F.mono]);
    // The bold weights too, or the first card can come out in a fallback face.
    await Promise.all(['600', '700'].map((w) => document.fonts.load(`${w} 32px ${F.sans}`))).catch(() => {});
    const photo = await loadImage(d.image);

    const W = CONSOLE_CARD.width, H = CONSOLE_CARD.height, P = 64, CW = W - 2 * P;
    const { canvas, ctx } = createCanvas(W, H, scale);

    rect(ctx, 0, 0, W, H, SHARE.page);
    rainbowBar(ctx, 0, 0, W, 12);
    brandMark(ctx, P, 98, F.pixel, 22, CYAN);
    text(ctx, 'Handheld specs', W - P, 96, `22px ${F.mono}`, SHARE.fgMuted, 'right');

    // Brand, name, meta
    let y = 178;
    if (d.brand) { text(ctx, d.brand, P, y, `26px ${F.mono}`, CYAN); y += 66; } else y += 30;
    fitText(ctx, d.name, P, y, CW, 68, 40, F.sans, 700, SHARE.fg);
    y += 44;
    const sub = [d.meta, d.config].filter(Boolean).join(' · ');
    if (sub) text(ctx, sub, P, y, `22px ${F.mono}`, SHARE.fgSecondary);

    // Photo panel
    y += 34;
    const ph = 420;
    rect(ctx, P, y, CW, ph, CYAN_DEEP);
    dotGrid(ctx, P, y, CW, ph, 'rgba(255,255,255,0.14)');
    if (photo) drawPixelArt(ctx, photo, P + 60, y + 50, CW - 120, ph - 100);
    else text(ctx, 'No photo yet', W / 2, y + ph / 2 + 10, `24px ${F.pixel}`, 'rgba(255,255,255,0.8)', 'center');
    if (d.score) tag(ctx, `Circuit Score ${d.score.score}`, P + 24, y + 24, `20px ${F.mono}`, '#ffffff', '#000000');
    y += ph;

    // Price and score
    y += 64;
    let x = P;
    text(ctx, 'Price', x, y, `20px ${F.mono}`, SHARE.fgMuted);
    text(ctx, d.price ? `$${d.price}` : 'No price yet', x, y + 50, `600 ${d.price ? 44 : 30}px ${F.sans}`, SHARE.fg);
    x += 260;
    if (d.score) {
        text(ctx, 'Circuit Score', x, y, `20px ${F.mono}`, SHARE.fgMuted);
        text(ctx, String(d.score.score), x, y + 50, `600 44px ${F.sans}`, SHARE.fg);
        ctx.font = `600 44px ${F.sans}`;
        const bx = x + ctx.measureText(String(d.score.score)).width + 20, bw = 220, by = y + 26;
        const { reach, polish, feel } = d.score.parts;
        rect(ctx, bx, by, bw * reach / 100, 12, '#8b5cf6');
        rect(ctx, bx + bw * reach / 100, by, bw * polish / 100, 12, '#22d3ee');
        rect(ctx, bx + bw * (reach + polish) / 100, by, bw * feel / 100, 12, '#34d399');
        strokeRect(ctx, bx, by, bw, 12, 'rgba(255,255,255,0.4)');
    }

    // Key specs, three rows of two boxes sharing borders, each with its colour line on top
    y += 92;
    const specs = d.specs.filter(([, v]) => v).slice(0, 6);
    const cols = 2, bw = CW / cols, bh = 104;
    specs.forEach(([label, value, sub2], i) => {
        const bx = P + (i % cols) * bw, by = y + Math.floor(i / cols) * bh;
        rect(ctx, bx, by, bw, bh, SHARE.card);
        strokeRect(ctx, bx, by, bw, bh, SHARE.line);
        rect(ctx, bx, by, bw, 3, SPEC_ACCENT[label] ?? SHARE.lineStrong);
        text(ctx, label, bx + 20, by + 36, `18px ${F.mono}`, SHARE.fgMuted);
        ctx.font = `600 28px ${F.sans}`;
        const vw = Math.min(ctx.measureText(value!).width, bw - 40);
        fitText(ctx, value!, bx + 20, by + 78, bw - 40, 28, 18, F.sans, 600, SHARE.fg);
        if (sub2 && vw + 40 < bw - 60) fitText(ctx, sub2, bx + 20 + vw + 14, by + 78, bw - 40 - vw - 14, 20, 14, F.mono, 400, SHARE.fgSecondary);
    });

    // Footer
    const fy = H - 104;
    rect(ctx, P, fy, CW, 1, SHARE.line);
    text(ctx, 'Full specs and emulation at', P, fy + 46, `20px ${F.mono}`, SHARE.fgMuted);
    fitText(ctx, `theretrocircuit.com${d.path}`, P, fy + 78, CW - 140, 26, 18, F.sans, 600, SHARE.fg);
    drawBit(ctx, W - P - 104, fy + 14, 76);

    return canvas;
}
