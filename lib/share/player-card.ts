/* The picture of a player's stats: the year, how many games, when, and the handhelds they were
 * beaten on. 1080 x 1350 (4:5), in the profile's lavender. Drawn with the shared kit in ./canvas. */

import { RAINBOW, createCanvas, fitText, fontsReady, fonts, loadImage, rect, text, type Ctx } from './canvas';
import { mascotSvg } from '../../components/console-v2/Mascot';
import type { Handheld, Player } from '../players/types';
import { bestRated, plural, statsLine, type Span, type Stats } from '../players/stats';

export const PLAYER_CARD = { width: 1080, height: 1350 };
const BAND = '#cfc9ee', INK = '#17131f', SOFT = '#453e5c', LINE = '#9f96cb', VIOLET = '#6d3fe0';

function drawHandheld(ctx: Ctx, img: HTMLImageElement | null, h: Handheld | null, x: number, y: number, w: number, tall: number) {
    if (!img || !h) {
        // The pixel handheld of the shelf.
        const s = Math.floor(Math.min(w / 22, tall / 12)), left = x + (w - 22 * s) / 2, top = y + (tall - 12 * s) / 2;
        const px = (a: number, b: number, c: number, d: number, fill: string) => rect(ctx, left + a * s, top + b * s, c * s, d * s, fill);
        px(2, 0, 18, 12, INK); px(0, 2, 22, 8, INK); px(1, 1, 20, 10, INK);
        px(2, 1, 18, 10, LINE); px(1, 2, 20, 8, LINE); px(6, 2, 10, 8, INK);
        px(3, 4, 1, 3, INK); px(2, 5, 3, 1, INK); px(19, 4, 1, 1, INK); px(18, 6, 1, 1, INK);
        return;
    }
    const m = h.photo?.meta, c = m?.crop ?? { x: 0, y: 0, w: 1, h: 1 };
    const sw = img.naturalWidth * c.w, sh = img.naturalHeight * c.h;
    const k = Math.min(w / sw, tall / sh);
    ctx.save();
    ctx.imageSmoothingEnabled = (m?.width ?? 999) > 260;
    ctx.imageSmoothingQuality = 'high';
    if (m?.backdrop === 'white') ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(img, img.naturalWidth * c.x, img.naturalHeight * c.y, sw, sh, x + (w - sw * k) / 2, y + (tall - sh * k) / 2, sw * k, sh * k);
    ctx.restore();
}

function drawStars(ctx: Ctx, n: number, right: number, cy: number, r: number) {
    for (let i = 0; i < 5; i++) {
        const cx = right - r - (4 - i) * r * 2.3;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
            const a = -Math.PI / 2 + (k * Math.PI) / 5, d = k % 2 ? r * 0.42 : r;
            ctx.lineTo(cx + d * Math.cos(a), cy + d * Math.sin(a));
        }
        ctx.closePath();
        ctx.fillStyle = i < n ? VIOLET : LINE;
        ctx.fill();
    }
}

export async function renderPlayerCard({ player, stats, span, handhelds }: { player: Player; stats: Stats; span: Span; handhelds: Map<string, Handheld> }): Promise<HTMLCanvasElement> {
    const F = fonts();
    const read = getComputedStyle(document.body).getPropertyValue('--font-read').trim() || F.sans;
    await fontsReady([F.pixel, read]);
    await Promise.all(['400', '700', '800'].map((w) => document.fonts.load(`${w} 40px ${read}`))).catch(() => {});

    // With rated games the handhelds move closer together, to make room for the best three.
    const best = bestRated(stats.games, 3), tight = best.length > 0;
    const top = stats.devices.slice(0, stats.devices.length > 4 || tight ? 3 : 4);
    const found = top.map((d) => (d.consoleId ? handhelds.get(d.consoleId) ?? null : null));
    const art = mascotSvg(player.mascot);
    const [mascot, ...photos] = await Promise.all([
        loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.svg)}`),
        ...found.map((h) => loadImage(h?.photo ? h.photo.meta?.src ?? h.photo.url : null)),
    ]);

    const W = PLAYER_CARD.width, H = PLAYER_CARD.height, P = 64, CW = W - 2 * P;
    const { canvas, ctx } = createCanvas(W, H);
    rect(ctx, 0, 0, W, H, BAND);

    // Who and when
    const mh = 118, mw = (art.width / art.height) * mh;
    if (mascot) { ctx.imageSmoothingEnabled = false; ctx.drawImage(mascot, P, 56, mw, mh); ctx.imageSmoothingEnabled = true; }
    fitText(ctx, player.name, P + mw + 28, 134, CW - mw - 28, 56, 32, read, 700, INK);
    fitText(ctx, span === 'all' ? 'All my games' : `My ${span}`, P - 4, 312, CW, 132, 80, read, 800, INK);
    fitText(ctx, statsLine(stats), P, 372, CW, 38, 24, read, 400, INK);

    // One square per game, stacked by month
    const base = 610, cols = stats.columns, step = CW / Math.max(cols.length, 6), max = Math.max(1, ...cols.map((c) => c.n));
    const unit = Math.min(24, 180 / max), gap = unit > 8 ? 4 : unit > 4 ? 1 : 0;
    cols.forEach((c, i) => {
        const x = P + i * step + 4, w = step - 8;
        if (!gap) rect(ctx, x, base - c.n * unit, w, c.n * unit, VIOLET);
        else for (let k = 0; k < c.n; k++) rect(ctx, x, base - (k + 1) * unit, w, unit - gap, VIOLET);
        rect(ctx, x, base, w, 6, c.n ? INK : LINE);
        text(ctx, c.label, x + w / 2, base + 42, `400 26px ${read}`, c.n ? INK : SOFT, 'center');
    });

    // What they were played on
    let y = 726;
    const rest = stats.devices.length - top.length, row = tight ? 88 : 118, tall = tight ? 72 : 96, mid = tight ? 36 : 48, most = top[0]?.n ?? 1;
    text(ctx, 'What I played on', P, y, `800 40px ${read}`, INK);
    y += 24;
    top.forEach((d, i) => {
        drawHandheld(ctx, photos[i], found[i], P, y + 8, 180, tall);
        fitText(ctx, found[i]?.name ?? d.name, P + 212, y + mid, CW - 212 - 110, 34, 22, read, 700, INK);
        rect(ctx, P + 212, y + mid + 20, CW - 212 - 110, 16, LINE);
        rect(ctx, P + 212, y + mid + 20, ((CW - 212 - 110) * d.n) / most, 16, VIOLET);
        text(ctx, d.n.toLocaleString('en-US'), W - P, y + mid + 34, `800 48px ${read}`, INK, 'right');
        y += row;
    });
    if (rest > 0) {
        if (tight) text(ctx, `and ${rest} more`, W - P, 726, `400 30px ${read}`, SOFT, 'right');
        else text(ctx, `and ${rest} more`, P + 212, y + 34, `400 30px ${read}`, SOFT);
    }
    if (tight) {
        y = Math.max(y + 58, 1072);
        text(ctx, 'My best rated', P, y, `800 40px ${read}`, INK);
        best.forEach((g, i) => {
            fitText(ctx, g.title, P, y + 52 + i * 46, CW - 220, 32, 24, read, 700, INK);
            drawStars(ctx, g.rating!, W - P, y + 41 + i * 46, 15);
        });
    } else if (stats.systems.length > 1 && y < 1130) {
        const names = stats.systems.slice(0, 3).map((s) => `${s.name} (${s.n})`).join(', ');
        fitText(ctx, `Mostly ${names}`, P, Math.max(y + 60, 1190), CW, 30, 20, read, 400, INK);
    }

    // The site
    rect(ctx, 0, H - 104, W, 104, INK);
    const seg = W / RAINBOW.length;
    RAINBOW.forEach((c, i) => rect(ctx, i * seg, H - 104, Math.ceil(seg), 6, c));
    text(ctx, 'RETRO CIRCUIT', P, H - 40, `24px ${F.pixel}`, '#f1eff6');
    text(ctx, player.is_public ? `theretrocircuit.com/u/${player.slug}` : 'theretrocircuit.com', W - P, H - 40, `400 28px ${read}`, '#f1eff6', 'right');
    return canvas;
}

export const playerCardAlt = (name: string, span: Span, s: Stats) => (
    `${name}, ${span === 'all' ? 'all years' : span}: ${statsLine(s)}. ${s.devices.slice(0, 3).map((d) => `${d.name}, ${plural(d.n, 'game')}`).join('. ')}.`
);
