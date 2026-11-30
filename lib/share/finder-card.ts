/* The Finder results share image: your three handhelds and your eight answers, in the
 * answer colours. 1080 x 1350 (4:5), the size that fills a phone feed without cropping.
 * Drawn with the shared kit in ./canvas. */

import {
    SHARE, fonts, fontsReady, createCanvas, loadImage, rect, strokeRect, dotGrid, drawContain,
    text, fitText, wrapText, tag, rainbowBar, brandMark, drawBit, toBlob,
} from './canvas';

export interface FinderCardPick {
    name: string;
    brand?: string | null;
    price?: number | null;
    label: string;
    reason?: string | null;
    image?: string | null;
}

export interface FinderCardAnswer {
    /** Short question name, e.g. "Budget". */
    question: string;
    answer: string;
    /** Hex colours of the picked options (several for must-haves). */
    colors: string[];
}

export interface FinderCardData {
    picks: FinderCardPick[];
    answers: FinderCardAnswer[];
    gift?: boolean;
}

export const FINDER_CARD = { width: 1080, height: 1350 };
const ALT_TAG = ['#22d3ee', '#f43f5e']; // same as the results page labels
/** "Best Performance for Budget" -> "Best performance for budget" (sentence case). */
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

export async function renderFinderCard(d: FinderCardData, scale = 1): Promise<HTMLCanvasElement> {
    const F = fonts();
    await fontsReady([F.pixel, F.sans, F.mono]);
    const images = await Promise.all(d.picks.slice(0, 3).map((p) => loadImage(p.image)));

    const W = FINDER_CARD.width, H = FINDER_CARD.height, P = 64, CW = W - 2 * P;
    const { canvas, ctx } = createCanvas(W, H, scale);

    rect(ctx, 0, 0, W, H, SHARE.page);
    rainbowBar(ctx, 0, 0, W, 12);

    // Brand row
    brandMark(ctx, P, 98, F.pixel, 22);
    text(ctx, 'Handheld Finder', W - P, 96, `22px ${F.mono}`, SHARE.fgMuted, 'right');

    // Title, like the page titles: pixel font, second word in the page colour, then "_"
    const lead = 'My ', accent = d.gift ? 'gift picks' : 'matches';
    ctx.font = `38px ${F.pixel}`;
    const leadW = ctx.measureText(lead).width;
    text(ctx, lead, P, 186, `38px ${F.pixel}`, SHARE.fg);
    const grad = ctx.createLinearGradient(P + leadW, 0, P + leadW + ctx.measureText(accent).width, 0);
    grad.addColorStop(0, '#8b5cf6');
    grad.addColorStop(1, '#c4b5fd');
    ctx.font = `38px ${F.pixel}`;
    ctx.fillStyle = grad;
    ctx.fillText(accent, P + leadW, 186);
    text(ctx, '_', P + leadW + ctx.measureText(accent).width, 186, `38px ${F.pixel}`, SHARE.violet);

    // Winner
    const [win, ...alts] = d.picks;
    let y = 222;
    if (win) {
        const h = 400;
        rect(ctx, P, y, CW, h, SHARE.violetDeep);
        dotGrid(ctx, P, y, CW, h, 'rgba(255,255,255,0.14)');
        if (images[0]) drawContain(ctx, images[0], P + 32, y + 36, 340, 328);
        const x = P + 404, maxW = CW - 404 - 36;
        tag(ctx, sentence(win.label), x, y + 40, `20px ${F.mono}`, '#ffffff', '#000000');
        if (win.brand) text(ctx, win.brand, x, y + 128, `22px ${F.mono}`, '#ddd6fe');
        fitText(ctx, win.name, x, y + 190, maxW, 60, 34, F.sans, 700, '#ffffff');
        if (win.price) text(ctx, `$${win.price}`, x, y + 248, `600 40px ${F.sans}`, '#ffffff');
        if (win.reason) wrapText(ctx, win.reason, x, y + 300, maxW, 32, `22px ${F.sans}`, '#ede9fe', 3);
        y += h + 16;
    }

    // Two alternatives side by side
    const cardW = (CW - 16) / 2, cardH = 190;
    alts.slice(0, 2).forEach((a, i) => {
        const x = P + i * (cardW + 16);
        rect(ctx, x, y, cardW, cardH, SHARE.card);
        strokeRect(ctx, x, y, cardW, cardH, SHARE.line);
        tag(ctx, sentence(a.label), x + 20, y + 20, `17px ${F.mono}`, ALT_TAG[i], '#000000', 10, 30);
        if (images[i + 1]) drawContain(ctx, images[i + 1]!, x + 20, y + 64, 112, 106);
        const tx = x + 152, maxW = cardW - 152 - 20;
        fitText(ctx, a.name, tx, y + 112, maxW, 32, 20, F.sans, 600, SHARE.fg);
        if (a.price) text(ctx, `$${a.price}`, tx, y + 154, `600 26px ${F.sans}`, SHARE.fg);
    });
    if (alts.length) y += cardH;

    // Answers: two columns of four, each with the colour of the answer you picked
    y += 76;
    text(ctx, 'My answers', P, y, `22px ${F.pixel}`, SHARE.fg);
    y += 30;
    const colW = (CW - 32) / 2, rowH = 72;
    d.answers.slice(0, 8).forEach((a, i) => {
        const col = i < 4 ? 0 : 1;
        const x = P + col * (colW + 32), ry = y + (i % 4) * rowH;
        a.colors.slice(0, 5).forEach((c, k) => rect(ctx, x + k * 20, ry + 10, 16, 16, c));
        text(ctx, a.question, x + Math.max(1, a.colors.length) * 20 + 8, ry + 25, `18px ${F.mono}`, SHARE.fgMuted);
        fitText(ctx, a.answer, x, ry + 58, colW, 24, 17, F.sans, 500, SHARE.fg);
    });

    // Footer: where to find yours, and Bit waving
    const fy = H - 104;
    rect(ctx, P, fy, CW, 1, SHARE.line);
    text(ctx, 'Find yours at', P, fy + 46, `20px ${F.mono}`, SHARE.fgMuted);
    text(ctx, 'theretrocircuit.com/finder', P, fy + 78, `600 26px ${F.sans}`, SHARE.fg);
    drawBit(ctx, W - P - 104, fy + 14, 76);

    return canvas;
}

export async function finderCardBlob(d: FinderCardData): Promise<Blob | null> {
    return toBlob(await renderFinderCard(d, 1));
}
