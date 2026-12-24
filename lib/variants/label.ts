/* Variant names come from the import as shorthand: "16+512", "16+1T", "3/128",
 * "12G_DPAD_TOP", or blank. This turns them into something a reader can parse
 * ("16 GB · 512 GB", "12 GB · D-pad on top") without touching the stored value. */

const size = (n: string, unit?: string) => (/^t/i.test(unit ?? '') ? `${n} TB` : `${n} GB`);

export function variantLabel(name: string | null | undefined): string {
    let s = (name ?? '').trim();
    if (!s) return 'Standard';

    // 12G_DPAD_TOP -> 12 GB · D-pad on top
    const code = s.match(/^(\d+)G_([A-Z_]+)$/);
    if (code) {
        const rest = code[2].toLowerCase().split('_')
            .map((w) => (w === 'dpad' ? 'D-pad' : w))
            .join(' ')
            .replace(/ top$/, ' on top');
        return `${code[1]} GB · ${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
    }

    // 16+512, 16+1T, 3/128, 32/1TB  ->  16 GB · 512 GB
    s = s.replace(/\b(\d+)\s*[+/]\s*(\d+)(?:\s*(TB|T|GB|G))?\b/gi, (_m, ram, rom, unit) => `${ram} GB · ${size(rom, unit)}`);
    // LCD + 256, OLED + 1TB. Not the plus of a chip name: "Ryzen AI Max+ 388".
    s = s.replace(/(?<=\s)\+\s*(\d+)(?:\s*(TB|T|GB))?\b/gi, (_m, n, unit) => `· ${size(n, unit)}`);
    return s;
}
