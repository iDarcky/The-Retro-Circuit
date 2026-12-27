import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import StatsView from '../../../components/player/StatsView';
import { ownPlayer } from '../../../lib/players/own';
import { spanOf, yearsOf } from '../../../lib/players/stats';
import { GAME_COLUMNS, type PlayerGame } from '../../../lib/players/types';

export const metadata = {
    title: 'My stats | The Retro Circuit',
    robots: { index: false, follow: false },
};

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ year?: string | string[] }> }) {
    const { year } = await searchParams;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    const { player } = await ownPlayer(supabase, user);
    if (!player) redirect('/profile');
    const { data, error } = await supabase.from('player_games').select(GAME_COLUMNS).eq('player_id', user.id).limit(1000);
    if (error) throw new Error(`stats: ${error.message}`);
    const games = (data ?? []) as PlayerGame[], years = yearsOf(games);
    if (years.length === 0) redirect('/profile');
    const asked = typeof year === 'string' ? spanOf(year) : null;
    return <StatsView own player={player} games={games} span={asked === 'all' || (asked && years.includes(asked)) ? asked : years[0]} />;
}
