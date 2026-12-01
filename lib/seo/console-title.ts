/**
 * One title pattern for every console page, built from the database:
 *
 *   {Brand} {Name} Specs: {chip}, {screen size} {panel}, ${launch price}
 *   e.g. `Retroid Pocket 6 Specs: Snapdragon 8 Gen 2, 5.5" AMOLED, $244`
 *
 * Why this shape:
 * - People search "<device> specs" and "<device> price"; the title answers both
 *   before the click.
 * - Google shows the site name on its own line above the title, so the
 *   "| The Retro Circuit" suffix only pushed the useful words past the cut-off.
 * - Google cuts titles at roughly 60 characters, so parts are dropped from the end
 *   (price, then screen) until it fits. A page missing data just gets a shorter
 *   title, never a gap.
 */

export interface ConsoleTitleInput {
  brand?: string | null;
  name: string;
  socVendor?: string | null;
  socName?: string | null;
  screenSizeInch?: number | string | null;
  displayType?: string | null;
  priceUsd?: number | string | null;
}

export const TITLE_MAX = 62;

/** "IPS LCD" -> "IPS", "OLED Display" -> "OLED": keep the panel type, drop filler. */
function shortDisplay(display?: string | null): string | null {
  if (!display?.trim()) return null;
  const d = display.trim();
  const known = d.match(/\b(AMOLED|OLED|IPS|TFT|LTPS|LCD)\b/i);
  return known ? known[1].toUpperCase() : d.split(/\s+/)[0];
}

/** "A523" alone is cryptic, "Allwinner A523" is searchable. Snapdragon names stand alone. */
function chipName(vendor?: string | null, name?: string | null): string | null {
  if (!name?.trim()) return null;
  const n = name.trim();
  if (!vendor?.trim()) return n;
  if (/snapdragon|dimensity|helio|tensor|ryzen|core|tegra|unisoc|rockchip|allwinner|mediatek|apple|intel|amd/i.test(n)) return n;
  return `${vendor.trim()} ${n}`;
}

function toNumber(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function consoleTitle(input: ConsoleTitleInput): string {
  const device = [input.brand?.trim(), input.name.trim()].filter(Boolean).join(' ');
  const base = `${device} Specs`;

  const parts: string[] = [];
  const chip = chipName(input.socVendor, input.socName);
  if (chip) parts.push(chip);

  const size = toNumber(input.screenSizeInch);
  const screen = [size ? `${+size.toFixed(2)}"` : null, shortDisplay(input.displayType)].filter(Boolean).join(' ');
  if (screen) parts.push(screen);

  const price = toNumber(input.priceUsd);
  if (price) parts.push(`$${Math.round(price)}`);

  // Drop from the end (price, then screen, then chip) until it fits.
  while (parts.length > 0 && `${base}: ${parts.join(', ')}`.length > TITLE_MAX) parts.pop();
  return parts.length ? `${base}: ${parts.join(', ')}` : base;
}
