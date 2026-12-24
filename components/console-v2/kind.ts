/* The four kinds of handheld. Each has its own top colour (components/look/look.css, `data-kind`),
 * a mascot, and one plain line saying what the kind means (owner, Dec 2026). */

export type Kind = 'emulation' | 'legacy' | 'pc_gaming' | 'fpga';

export const KINDS: Record<Kind, { label: string; line: string; mascot: string }> = {
    emulation: { label: 'Emulation', line: 'Plays games from older systems', mascot: 'Mimic' },
    legacy: { label: 'Original', line: 'The real console, plays its own games', mascot: 'Bitty' },
    pc_gaming: { label: 'PC', line: 'Runs Windows or SteamOS games', mascot: 'Lappy' },
    fpga: { label: 'FPGA', line: 'Rebuilds old chips in hardware, plays real carts', mascot: 'Chipper' },
};

export const kindOf = (category: unknown): Kind | null => (typeof category === 'string' && category in KINDS ? (category as Kind) : null);
