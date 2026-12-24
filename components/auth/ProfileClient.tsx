'use client';

import { useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { useRouter } from 'next/navigation';
import { retroAuth } from '../../lib/auth';
import AvatarSelector from '../ui/AvatarSelector';
import { RETRO_AVATARS } from '../../data/avatars';
import { Look, Band } from '../look/Look';
import { button, COLUMN } from '../look/styles';
import type { User } from '@supabase/supabase-js';

type ProfileClientProps = {
    initialUser: User;
    initialAdminStatus: boolean;
};

export default function ProfileClient({ initialUser, initialAdminStatus }: ProfileClientProps) {
    const router = useRouter();
    const [user] = useState<User>(initialUser);
    const [isAdmin] = useState(initialAdminStatus);
    const [avatarId, setAvatarId] = useState(initialUser.user_metadata?.avatar_id || 'pilot');
    const [editingAvatar, setEditingAvatar] = useState(false);

    const handleLogout = async () => {
        await retroAuth.signOut();
        router.push('/');
    };

    const handleAvatarUpdate = async (id: string) => {
        setAvatarId(id);
        await retroAuth.updateAvatar(id);
        setEditingAvatar(false);
    };

    const CurrentAvatar = RETRO_AVATARS.find(a => a.id === avatarId)?.svg || RETRO_AVATARS[0].svg;

    return (
        <Look page="home" tone="violet" className="pb-10 lg:pb-16">
            <Band
                title={user.user_metadata?.username || 'User'}
                lead={<span className="break-words">{user.email}</span>}
                artCentered
                art={(
                    <div className="mb-8 lg:mb-12 w-[130px] h-[130px] lg:w-[170px] lg:h-[170px] bg-band-ink text-band flex items-center justify-center">
                        <CurrentAvatar className="w-3/5 h-3/5" />
                    </div>
                )}
            >
                <button type="button" aria-expanded={editingAvatar} onClick={() => setEditingAvatar(!editingAvatar)} className={`${button.bandLine} mt-6`}>
                    {editingAvatar ? 'Keep this picture' : 'Change picture'}
                </button>
            </Band>

            <div className={`${COLUMN} pt-9 lg:pt-12`}>
                <div className="max-w-[560px] flex flex-col gap-8">
                    {editingAvatar && <AvatarSelector selectedId={avatarId} onSelect={handleAvatarUpdate} />}
                    <div className="flex flex-col sm:flex-row gap-3">
                        {isAdmin && <Link href="/admin" className={button.main}>Open the admin</Link>}
                        <button type="button" onClick={handleLogout} className={button.line}>Sign out</button>
                    </div>
                </div>
            </div>
        </Look>
    );
}
