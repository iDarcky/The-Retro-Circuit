/* The VS comparison share image: the arcade split (blue Player 1, red Player 2, cut by a
 * diagonal, VS badge on the seam) and the key specs scoreboard. 1080 x 1350 (4:5), like
 * the Finder card. Drawn with the shared kit in ./canvas. */

import {
    SHARE, fonts, fontsReady, createCanvas, loadImage, rect, dotGrid, drawPixelArt,
    text, fitText, rainbowBar, brandMark, drawBit, type Ctx,
} from './canvas';

export interface VsCardSide {
    brand?: string | null;
    name: string;
    /** Configuration name when it is not the default. */
    config?: string | null;
    price?: number | null;
    score?: number | null;
    image?: string | null;
}

export interface VsCardData {
    a: VsCardSide;
    b: VsCardSide;
    /** Key spec rows: label, value for a, value for b, which side wins. */
    rows: { label: string; a: string | null; b: string | null; win: 'a' | 'b' | null }[];
    /** Path shown in the footer, e.g. "/arena/retroid-pocket-5-vs-rg-477v". */
    path: string;
}

export const VS_CARD = { width: 1080, height: 1350 };
const BLUE = '#1d4ed8', RED = '#b91c1c', BLUE_TEXT = '#60a5fa', RED_TEXT = '#f87171';

function polygon(ctx: Ctx, pts: [number, number][], fill: string) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
}

export async function renderVsCard(d: VsCardData, scale = 1): Promise<HTMLCanvasElement> {
    const F = fonts();
    await fontsReady([F.pixel, F.sans, F.mono]);
    // The bold weights too, or the first card can come out in a fallback face.
    await Promise.all(['600', '700'].map((w) => document.fonts.load(`${w} 32px ${F.sans}`))).catch(() => {});
    const [ia, ib] = await Promise.all([loadImage(d.a.image), loadImage(d.b.image)]);

    const W = VS_CARD.width, H = VS_CARD.height, P = 64, CW = W - 2 * P;
    const { canvas, ctx } = createCanvas(W, H, scale);

    rect(ctx, 0, 0, W, H, SHARE.page);
    rainbowBar(ctx, 0, 0, W, 12);
    brandMark(ctx, P, 98, F.pixel, 22, '#3b82f6');
    text(ctx, 'VS Mode', W - P, 96, `22px ${F.mono}`, SHARE.fgMuted, 'right');

    // Title: "Head to head_", the second "head" in the VS gradient
    const lead = 'Head to ', accent = 'head';
    ctx.font = `38px ${F.pixel}`;
    const leadW = ctx.measureText(lead).width, accW = ctx.measureText(accent).width;
    text(ctx, lead, P, 186, `38px ${F.pixel}`, SHARE.fg);
    const grad = ctx.createLinearGradient(P + leadW, 0, P + leadW + accW, 0);
    grad.addColorStop(0, '#3b82f6');
    grad.addColorStop(1, '#ef4444');
    ctx.font = `38px ${F.pixel}`;
    ctx.fillStyle = grad;
    ctx.fillText(accent, P + leadW, 186);
    text(ctx, '_', P + leadW + accW, 186, `38px ${F.pixel}`, '#ef4444');

    // The split
    const y0 = 222, sh = 560, mid = W / 2, lean = 40;
    polygon(ctx, [[P, y0], [mid + lean, y0], [mid - lean, y0 + sh], [P, y0 + sh]], BLUE);
    polygon(ctx, [[mid + lean, y0], [W - P, y0], [W - P, y0 + sh], [mid - lean, y0 + sh]], RED);
    dotGrid(ctx, P, y0, CW, sh, 'rgba(255,255,255,0.14)');

    const half = CW / 2;
    ([[d.a, ia, false], [d.b, ib, true]] as const).forEach(([s, img, right], i) => {
        const x0 = P + i * half;
        const inner = right ? x0 + 70 : x0 + 32;           // keep clear of the diagonal
        const innerW = half - 102;
        const tx = right ? x0 + half - 32 : x0 + 32;        // text anchor
        const align: CanvasTextAlign = right ? 'right' : 'left';
        text(ctx, right ? 'P2' : 'P1', tx, y0 + 52, `22px ${F.pixel}`, '#ffffff', align);
        if (img) drawPixelArt(ctx, img, inner, y0 + 84, innerW, 230);
        else text(ctx, '?', inner + innerW / 2, y0 + 220, `64px ${F.pixel}`, 'rgba(255,255,255,0.85)', 'center');

        let y = y0 + 368;
        if (s.brand) text(ctx, s.brand, tx, y, `22px ${F.mono}`, 'rgba(255,255,255,0.8)', align);
        y += 46;
        ctx.textAlign = align;
        fitText(ctx, s.name, tx, y, half - 64, 40, 24, F.sans, 700, '#ffffff');
        ctx.textAlign = 'left';
        if (s.config) text(ctx, s.config, tx, y + 32, `18px ${F.mono}`, 'rgba(255,255,255,0.8)', align);

        y = y0 + sh - 36;
        const price = s.price ? `$${s.price}` : '—';
        const score = s.score != null ? String(s.score) : '—';
        if (right) {
            text(ctx, 'Circuit Score', tx, y - 46, `18px ${F.mono}`, 'rgba(255,255,255,0.8)', 'right');
            text(ctx, score, tx, y, `600 38px ${F.sans}`, '#ffffff', 'right');
            text(ctx, 'Price', tx - 180, y - 46, `18px ${F.mono}`, 'rgba(255,255,255,0.8)', 'right');
            text(ctx, price, tx - 180, y, `600 38px ${F.sans}`, '#ffffff', 'right');
        } else {
            text(ctx, 'Price', tx, y - 46, `18px ${F.mono}`, 'rgba(255,255,255,0.8)');
            text(ctx, price, tx, y, `600 38px ${F.sans}`, '#ffffff');
            text(ctx, 'Circuit Score', tx + 160, y - 46, `18px ${F.mono}`, 'rgba(255,255,255,0.8)');
            text(ctx, score, tx + 160, y, `600 38px ${F.sans}`, '#ffffff');
        }
    });

    // VS badge on the seam
    const bw = 104, bh = 70, by = y0 + 165;
    rect(ctx, mid - bw / 2, by, bw, bh, '#ffffff');
    text(ctx, 'VS', mid, by + bh / 2 + 15, `30px ${F.pixel}`, '#000000', 'center');

    // Scoreboard
    const rows = d.rows.filter((r) => r.a || r.b).slice(0, 6);
    let y = y0 + sh + 70;
    const wa = rows.filter((r) => r.win === 'a').length, wb = rows.filter((r) => r.win === 'b').length;
    text(ctx, 'Key specs won', P, y, `22px ${F.pixel}`, SHARE.fg);
    ctx.font = `600 34px ${F.sans}`;
    const bWidth = ctx.measureText(String(wb)).width;
    text(ctx, String(wb), W - P, y + 4, `600 34px ${F.sans}`, RED_TEXT, 'right');
    text(ctx, '–', W - P - bWidth - 14, y + 4, `600 34px ${F.sans}`, SHARE.fgMuted, 'right');
    ctx.font = `600 34px ${F.sans}`;
    const dashW = ctx.measureText('–').width;
    text(ctx, String(wa), W - P - bWidth - 28 - dashW, y + 4, `600 34px ${F.sans}`, BLUE_TEXT, 'right');

    y += 26;
    const rh = 52;
    rows.forEach((r, i) => {
        const ry = y + i * rh;
        rect(ctx, P, ry + rh - 1, CW, 1, SHARE.line);
        text(ctx, r.label, mid, ry + 34, `18px ${F.mono}`, SHARE.fgMuted, 'center');
        const colW = CW / 2 - 110;
        ctx.textAlign = 'left';
        fitText(ctx, r.a ?? '—', P, ry + 35, colW, 24, 16, F.sans, r.win === 'a' ? 700 : 400, r.win === 'a' ? BLUE_TEXT : SHARE.fgSecondary);
        ctx.textAlign = 'right';
        fitText(ctx, r.b ?? '—', W - P, ry + 35, colW, 24, 16, F.sans, r.win === 'b' ? 700 : 400, r.win === 'b' ? RED_TEXT : SHARE.fgSecondary);
        ctx.textAlign = 'left';
    });

    // Footer
    const fy = H - 104;
    rect(ctx, P, fy, CW, 1, SHARE.line);
    text(ctx, 'The full comparison at', P, fy + 46, `20px ${F.mono}`, SHARE.fgMuted);
    fitText(ctx, `theretrocircuit.com${d.path}`, P, fy + 78, CW - 140, 26, 16, F.sans, 600, SHARE.fg);
    drawBit(ctx, W - P - 104, fy + 14, 76);

    return canvas;
}
