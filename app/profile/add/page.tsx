import { redirect } from 'next/navigation';
import { createClient } from '../../../lib/supabase/server';
import { ownPlayer } from '../../../lib/players/own';
import AddGame from '../../../components/player/AddGame';

export const metadata = {
    title: 'Add a game you beat | The Retro Circuit',
    robots: { index: false, follow: false },
};

export default async function AddGamePage({ searchParams }: { searchParams: Promise<{ handheld?: string | string[] }> }) {
    const { handheld } = await searchParams;
    const start = typeof handheld === 'string' && /^[a-z0-9-]{1,120}$/.test(handheld) ? handheld : null;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');
    // No profile and no name to make one with: that page asks for it first.
    if (!(await ownPlayer(supabase, user)).player) redirect('/profile');
    const [games, shelf] = await Promise.all([
        supabase.from('player_games').select('console_id, device_name').eq('player_id', user.id).order('created_at', { ascending: false }).limit(1000),
        supabase.from('player_handhelds').select('console_id').eq('player_id', user.id).order('created_at', { ascending: false }),
    ]);
    const bad = games.error ?? shelf.error;
    if (bad) throw new Error(`add a game: ${bad.message}`);

    const mine = new Map<string, { id: string | null; name: string }>();
    for (const g of games.data ?? []) {
        const key = g.console_id ?? g.device_name;
        if (!mine.has(key)) mine.set(key, { id: g.console_id, name: g.device_name });
    }
    for (const s of shelf.data ?? []) if (!mine.has(s.console_id)) mine.set(s.console_id, { id: s.console_id, name: '' });
    return <AddGame mine={[...mine.values()]} start={start} />;
}
