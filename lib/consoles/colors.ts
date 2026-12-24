/* Color squares on the console page. `available_colors` is free text typed from shop pages
 * ("Obsidian Black, Ice Soul White", "Black/Red", "Transparent Teal"), so each name is
 * matched on the color word inside it. Names that say nothing about a color ("Metal",
 * "Multiple") come back without one and are shown as words instead. */

export interface ColorSquare {
    name: string;
    /** One or two hex colors; null when the name is not a color we can draw. */
    fill: [string, string] | null;
}

/** First match wins, so the specific names sit above the plain ones. */
const COLORS: [RegExp, string | [string, string]][] = [
    [/16\s*-?bit/i, ['#DAD7E0', '#7B6BB5']],
    [/snes uk/i, ['#CFCBD6', '#4C7D5B']],
    [/watermelon/i, ['#3FA66B', '#F2637E']],
    [/rainbow|funtastic/i, ['#4AA3E8', '#F2637E']],
    [/b\.?\s*duck|pkm/i, '#F7CF3D'],
    [/toys-r-us/i, '#D8B04A'],
    [/retro power/i, ['#D5D1C6', '#B8336A']],
    [/rose gold/i, '#DDA796'],
    [/metallic rose|rose pink|candy|coral|sakura|blossom|pink/i, '#F2A3BE'],
    [/burgundy|wine/i, '#6E2136'],
    [/crimson|scarlet|lava|flare|cosmic red|\bred\b/i, '#CC2F3C'],
    [/champagne/i, '#DCC8A2'],
    [/bronze/i, '#A9744A'],
    [/dark brown|brown/i, '#553A2C'],
    [/orange/i, '#F0973F'],
    [/yellow/i, '#F5D042'],
    [/\bgold\b/i, '#D5AC52'],
    [/khaki/i, '#B7A77A'],
    [/lime|neon green|kiwi/i, '#9ED33B'],
    [/mint/i, '#A6E3C6'],
    [/turquoise|teal/i, '#2FAFA8'],
    [/cyan|aqua/i, '#4CC9E6'],
    [/green/i, '#4FA36A'],
    [/light purple|lavender|lilac/i, '#BCA7E8'],
    [/indigo|gamecube|\bgc\b/i, '#5B4FA8'],
    [/berry/i, '#A33A73'],
    [/purple/i, '#7D52C4'],
    [/navy|midnight blue/i, '#233058'],
    [/light blue|sky blue|ice blue|crystal blue/i, '#9CCBEE'],
    [/cobalt|phantom blue|sapphire/i, '#2B4DA8'],
    [/blue/i, '#3F7FD9'],
    [/retro gr[ae]y|retro gb|dmg|^retro$|retro white|beige/i, '#CFC9BC'],
    [/snes|sfc/i, '#C5C2CC'],
    [/dark gr[ae]y|space gr[ae]y|cold gr[ae]y/i, '#5E6068'],
    [/titanium|platinum/i, '#B4B5B9'],
    [/silver/i, '#C9CDD4'],
    [/gr[ae]y/i, '#96979F'],
    [/black/i, '#1D1C22'],
    [/white|^transparent clear$|^clear$/i, '#F4F3F0'],
];

const hex = (name: string): string | [string, string] | null => COLORS.find(([re]) => re.test(name))?.[1] ?? null;
const first = (c: string | [string, string]) => (Array.isArray(c) ? c[0] : c);

/** "WHite" and "OBsidian Black" are typing slips; everything else keeps its spelling. */
const tidy = (n: string) => n.replace(/\s+/g, ' ').trim()
    .replace(/\b([A-Z])([A-Z])(?=[a-z]{2,})/g, (_m, a: string, b: string) => a + b.toLowerCase())
    .replace(/\bbit\b/i, 'bit').replace(/^16bit/i, '16 bit').replace(/\bGrey\b/g, 'Gray')
    .replace(/ (black|white)$/, (m) => ` ${m.trim().charAt(0).toUpperCase()}${m.trim().slice(1)}`)
    .replace(/^System:\s*/i, '').replace(/\s*Joycons:\s*/i, ' and ').replace(/^(Plastic|Gray Magnesium):\s*/i, '');

export function colorSquares(saved: unknown): ColorSquare[] {
    const raw = Array.isArray(saved) ? saved.join(',') : typeof saved === 'string' ? saved : '';
    const seen = new Set<string>();
    const out: ColorSquare[] = [];
    for (const part of raw.split(',')) {
        const name = tidy(part);
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());
        const halves = name.split(/\s*[/&]\s*|\s+and\s+/i).filter(Boolean);
        if (halves.length === 2) {
            const [a, b] = halves.map(hex);
            out.push({ name: `${halves[0]} and ${halves[1].charAt(0).toLowerCase()}${halves[1].slice(1)}`, fill: a && b ? [first(a), first(b)] : null });
            continue;
        }
        const c = hex(name);
        out.push({ name, fill: c ? (Array.isArray(c) ? c : [c, c]) : null });
    }
    return out;
}
