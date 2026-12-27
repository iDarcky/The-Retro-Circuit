'use server';

/* Everything a player can change about their own profile. Each action goes through the
 * cookie-aware client, so the row rules in the database decide who may write; the checks here are
 * for clear messages. A change that shows on the public page refreshes that page, which is static. */

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '../../lib/supabase/server';
import { createAdminClient } from '../../lib/supabase/admin';
import { makePlayer } from '../../lib/players/own';
import { yearsOf } from '../../lib/players/stats';
import { FIRST_YEAR, SYSTEMS } from '../../lib/players/types';

export type Result = { ok: true } | { ok: false; message: string };

const SORRY = 'Something went wrong. Please try again.';
const fail = (message: string = SORRY): Result => ({ ok: false, message });

async function me() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: player } = await supabase.from('players').select('slug, is_public').eq('id', user.id).maybeSingle();
    return { supabase, user, player: player as { slug: string; is_public: boolean } | null };
}
const SIGNED_OUT = 'You are signed out. Sign in and try again.';

type Ctx = NonNullable<Awaited<ReturnType<typeof me>>>;
/** The years this player has games in: each has its own public stats page. */
async function years({ supabase, user }: Ctx): Promise<number[]> {
    const { data } = await supabase.from('player_games').select('finished_year').eq('player_id', user.id).limit(1000);
    return yearsOf(data ?? []);
}
function refresh(slug: string, spans: number[]) {
    for (const path of ['', '/all', ...new Set(spans.map((y) => `/${y}`))]) {
        revalidatePath(`/u/${slug}${path}`);
        revalidatePath(`/u/${slug}${path}/opengraph-image`);
    }
}
/** `gone`: years that may have just lost their last game. */
async function refreshIfPublic(ctx: Ctx, gone: number[] = []) {
    if (ctx.player?.is_public) refresh(ctx.player.slug, [...await years(ctx), ...gone]);
}

export async function createPlayer(rawName: string): Promise<Result> {
    const ctx = await me();
    if (!ctx) return fail(SIGNED_OUT);
    if (ctx.player) return { ok: true };
    const made = await makePlayer(ctx.supabase, ctx.user, String(rawName ?? '').trim());
    return made.player ? { ok: true } : fail(made.message);
}

export async function setPublic(isPublic: boolean): Promise<Result> {
    const ctx = await me();
    if (!ctx?.player) return fail(SIGNED_OUT);
    const { error } = await ctx.supabase.from('players').update({ is_public: isPublic === true }).eq('id', ctx.user.id);
    if (error) { console.error('[players] visibility', error.message); return fail(); }
    refresh(ctx.player.slug, await years(ctx));
    return { ok: true };
}

const line = (max: number) => z.string().trim().max(max).transform((v) => v || null);
const Details = z.object({
    mascot: z.enum(['emulation', 'legacy', 'pc_gaming', 'fpga']),
    playing_now: line(120),
    playing_on: line(80),
    favourite: line(120),
});

export async function saveDetails(input: z.input<typeof Details>): Promise<Result> {
    const parsed = Details.safeParse(input);
    if (!parsed.success) return fail('One of the answers is too long.');
    const ctx = await me();
    if (!ctx?.player) return fail(SIGNED_OUT);
    const d = parsed.data;
    const { error } = await ctx.supabase.from('players')
        .update({ ...d, playing_on: d.playing_now ? d.playing_on : null })
        .eq('id', ctx.user.id);
    if (error) { console.error('[players] details', error.message); return fail(); }
    await refreshIfPublic(ctx);
    return { ok: true };
}

const Game = z.object({
    title: z.string().trim().min(1, 'Type the name of the game.').max(120, 'That name is too long.'),
    system: z.enum(SYSTEMS, 'Pick the system the game is for.'),
    consoleId: z.guid().nullable(),
    deviceName: z.string().trim().min(1, 'Pick what you played it on.').max(80, 'That handheld name is too long.'),
    year: z.number().int().min(FIRST_YEAR),
    month: z.number().int().min(1).max(12).nullable(),
    rating: z.number().int().min(1).max(5).nullable(),
});
export type GameInput = Omit<z.input<typeof Game>, 'system'> & { system: string };

export async function addGame(input: GameInput): Promise<Result> {
    const parsed = Game.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message);
    const g = parsed.data;
    // A day of slack, for people whose clock is ahead of the server's.
    const today = new Date(Date.now() + 86400000);
    if (g.year > today.getUTCFullYear() || (g.year === today.getUTCFullYear() && (g.month ?? 1) > today.getUTCMonth() + 1)) {
        return fail('That date is still in the future.');
    }
    const ctx = await me();
    if (!ctx?.player) return fail(SIGNED_OUT);
    const { error } = await ctx.supabase.from('player_games').insert({
        player_id: ctx.user.id,
        title: g.title,
        system: g.system,
        console_id: g.consoleId,
        device_name: g.deviceName,
        finished_year: g.year,
        finished_month: g.month,
        rating: g.rating,
    });
    if (error) {
        if (error.code === '23505') return fail('You already added this game on this handheld for that date. If you beat it again, pick the date of the second time.');
        if (error.message.includes('player_limit_reached')) return fail('Your profile is full: 1,000 games is the most it can hold.');
        console.error('[players] add game', error.message);
        return fail();
    }
    await refreshIfPublic(ctx);
    return { ok: true };
}

export async function rateGame(id: string, rating: number | null): Promise<Result> {
    if (rating !== null && ![1, 2, 3, 4, 5].includes(rating)) return fail();
    const ctx = await me();
    if (!ctx?.player) return fail(SIGNED_OUT);
    const { error } = await ctx.supabase.from('player_games').update({ rating }).eq('id', id).eq('player_id', ctx.user.id);
    if (error) { console.error('[players] rate game', error.message); return fail(); }
    await refreshIfPublic(ctx);
    return { ok: true };
}

export async function removeGame(id: string): Promise<Result> {
    const ctx = await me();
    if (!ctx?.player) return fail(SIGNED_OUT);
    const before = await years(ctx);
    const { error } = await ctx.supabase.from('player_games').delete().eq('id', id).eq('player_id', ctx.user.id);
    if (error) { console.error('[players] remove game', error.message); return fail(); }
    await refreshIfPublic(ctx, before);
    return { ok: true };
}

export async function addHandheld(consoleId: string): Promise<Result> {
    const ctx = await me();
    if (!ctx?.player) return fail(SIGNED_OUT);
    const { error } = await ctx.supabase.from('player_handhelds').insert({ player_id: ctx.user.id, console_id: consoleId });
    // Already there is fine.
    if (error && error.code !== '23505') {
        if (error.message.includes('player_limit_reached')) return fail('Your shelf is full: it holds 150 handhelds.');
        console.error('[players] add handheld', error.message);
        return fail();
    }
    await refreshIfPublic(ctx);
    return { ok: true };
}

/** Takes a handheld off the shelf, and the games beaten on it with it. One that is not in our
 *  catalogue only exists through its games, so it goes by its name. */
export async function removeHandheld(consoleId: string | null, deviceName: string): Promise<Result> {
    const ctx = await me();
    if (!ctx?.player) return fail(SIGNED_OUT);
    const { supabase, user } = ctx;
    const before = await years(ctx);
    const failed = (error: { message: string }) => { console.error('[players] remove handheld', error.message); return fail(); };
    if (consoleId) {
        const games = await supabase.from('player_games').delete().eq('player_id', user.id).eq('console_id', consoleId);
        if (games.error) return failed(games.error);
        const { error } = await supabase.from('player_handhelds').delete().eq('player_id', user.id).eq('console_id', consoleId);
        if (error) return failed(error);
    } else {
        // The shelf puts "My brick" and "my brick" together, so both go.
        const { data, error } = await supabase.from('player_games').select('device_name').eq('player_id', user.id).is('console_id', null).limit(1000);
        if (error) return failed(error);
        const wanted = String(deviceName).toLowerCase();
        for (const name of new Set((data ?? []).map((g) => g.device_name as string).filter((n) => n.toLowerCase() === wanted))) {
            const gone = await supabase.from('player_games').delete().eq('player_id', user.id).is('console_id', null).eq('device_name', name);
            if (gone.error) return failed(gone.error);
        }
    }
    await refreshIfPublic(ctx, before);
    return { ok: true };
}

/** Deletes the account itself; the profile, shelf and games go with it (on delete cascade). */
export async function deleteAccount(): Promise<Result> {
    const ctx = await me();
    if (!ctx) return fail(SIGNED_OUT);
    const { data: profile, error: readError } = await ctx.supabase.from('profiles').select('role').eq('id', ctx.user.id).maybeSingle();
    if (readError) return fail();
    // An admin account runs the site, so it can't be thrown away from a button.
    if (profile?.role === 'admin') return fail('This account runs the site, so it can’t be deleted here.');
    const before = await years(ctx);
    const { error } = await createAdminClient().auth.admin.deleteUser(ctx.user.id);
    if (error) { console.error('[players] delete account', error.message); return fail(); }
    await ctx.supabase.auth.signOut({ scope: 'local' });
    if (ctx.player) refresh(ctx.player.slug, before);
    return { ok: true };
}
