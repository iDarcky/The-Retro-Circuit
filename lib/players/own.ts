import type { SupabaseClient, User } from '@supabase/supabase-js';
import { nameProblem, PLAYER_COLUMNS, type Player } from './types';

type Made = { player: Player } | { player: null; message: string };

/** Makes the profile. Reads the row back from the insert itself: a second select of the same row
 *  in one render would get the first, empty answer again (React remembers identical fetches). */
export async function makePlayer(supabase: SupabaseClient, user: User, name: string): Promise<Made> {
    const problem = nameProblem(name);
    if (problem) return { player: null, message: problem };
    const { data, error } = await supabase.from('players').insert({ id: user.id, name }).select(PLAYER_COLUMNS).single();
    if (data) return { player: data as Player };
    if (error?.code === '23505') return { player: null, message: 'That name is taken. Try another one.' };
    if (error?.code === '23514') return { player: null, message: 'That name is not available. Try another one.' };
    console.error('[players] create', error?.message);
    return { player: null, message: 'Something went wrong. Please try again.' };
}

/** The signed-in person's profile. On the first visit after signing up it is made here, with the
 *  name they typed there; `problem` says why that did not work. */
export async function ownPlayer(supabase: SupabaseClient, user: User): Promise<{ player: Player | null; wanted: string; problem: string | null }> {
    const { data, error } = await supabase.from('players').select(PLAYER_COLUMNS).eq('id', user.id).maybeSingle();
    if (error) throw new Error(`profile: ${error.message}`);
    const wanted = String(user.user_metadata?.player_name ?? '').trim();
    if (data || !wanted) return { player: data as Player | null, wanted, problem: null };
    const made = await makePlayer(supabase, user, wanted);
    return { player: made.player, wanted, problem: made.player ? null : made.message };
}
