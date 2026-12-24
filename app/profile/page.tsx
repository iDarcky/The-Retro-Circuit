import { redirect } from 'next/navigation';
import { createClient } from '../../lib/supabase/server';
import OwnProfile from '../../components/player/OwnProfile';
import PickName from '../../components/player/PickName';
import { ownPlayer } from '../../lib/players/own';
import { GAME_COLUMNS, type PlayerGame } from '../../lib/players/types';

export const metadata = {
    title: 'My profile | The Retro Circuit',
    robots: { index: false, follow: false },
};

export default async function ProfilePage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');

    const { player, wanted, problem } = await ownPlayer(supabase, user);
    if (!player) return <PickName suggested={wanted} problem={problem} />;

    const [games, shelf, account] = await Promise.all([
        supabase.from('player_games').select(GAME_COLUMNS).eq('player_id', user.id).limit(1000),
        supabase.from('player_handhelds').select('console_id').eq('player_id', user.id).order('created_at'),
        supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    ]);
    const bad = games.error ?? shelf.error;
    if (bad) throw new Error(`profile: ${bad.message}`);

    return (
        <OwnProfile
            player={player}
            games={(games.data ?? []) as PlayerGame[]}
            shelf={(shelf.data ?? []).map((r) => r.console_id as string)}
            isAdmin={account.data?.role === 'admin'}
        />
    );
}
