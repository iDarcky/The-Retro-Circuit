'use client';

import { type FC } from 'react';
import { RETRO_AVATARS } from '../../data/avatars';

interface AvatarSelectorProps {
    selectedId: string;
    onSelect: (id: string) => void;
}

const AvatarSelector: FC<AvatarSelectorProps> = ({ selectedId, onSelect }) => {
    return (
        <div role="group" aria-label="Pick a picture" className="grid grid-cols-5 gap-2.5">
            {RETRO_AVATARS.map((avatar) => (
                <button
                    key={avatar.id}
                    type="button"
                    onClick={() => onSelect(avatar.id)}
                    aria-pressed={selectedId === avatar.id}
                    aria-label={avatar.name}
                    title={avatar.name}
                    className={`aspect-square flex items-center justify-center border-2 transition-colors ${
                        selectedId === avatar.id ? 'border-link bg-band text-band-ink' : 'border-line text-fg-secondary hover:border-fg-secondary hover:text-fg'
                    }`}
                >
                    <avatar.svg className="w-1/2 h-1/2" />
                </button>
            ))}
        </div>
    );
};

export default AvatarSelector;
