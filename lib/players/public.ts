import { cache } from 'react';
import { supabaseAnon } from '../supabase/anon';
import { GAME_COLUMNS, PLAYER_COLUMNS, type Player, type PlayerGame, type PlayerPage } from './types';

/** A profile as a stranger sees it, or null when it is private, hidden or not there. Read without
 *  any session, so the database's own rules decide. */
export const publicPlayer = cache(async (slug: string): Promise<PlayerPage | null> => {
    if (!/^[a-z0-9][a-z0-9_-]{2,19}$/.test(slug)) return null;
    const { data: player, error } = await supabaseAnon.from('players').select(PLAYER_COLUMNS).eq('slug', slug).maybeSingle();
    // Thrown, not turned into a 404: these pages are kept until the player changes something.
    if (error) throw new Error(`player ${slug}: ${error.message}`);
    if (!player) return null;
    const id = (player as Player).id;
    const [games, shelf] = await Promise.all([
        supabaseAnon.from('player_games').select(GAME_COLUMNS).eq('player_id', id).limit(1000),
        supabaseAnon.from('player_handhelds').select('console_id').eq('player_id', id).order('created_at'),
    ]);
    const bad = games.error ?? shelf.error;
    if (bad) throw new Error(`player ${slug}: ${bad.message}`);
    return { player: player as Player, games: (games.data ?? []) as PlayerGame[], shelf: (shelf.data ?? []).map((r) => r.console_id as string) };
});

/** Handhelds of a profile, the one with the most games first. */
export function handheldIds({ games, shelf }: PlayerPage): string[] {
    const n = new Map<string, number>(shelf.map((id) => [id, 0]));
    for (const g of games) if (g.console_id) n.set(g.console_id, (n.get(g.console_id) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
