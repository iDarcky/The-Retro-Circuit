import type { AdminStats, CatalogueRow, PopularRow } from '../../../lib/admin/stats';
import type { InsightExtras } from '../../../app/actions/admin-stats';
import type { Dates } from '../kit/range';

/** What every Insights tab gets. */
export interface TabProps {
    stats: AdminStats;
    extras: InsightExtras;
    consoles: CatalogueRow[];
    popular: PopularRow[];
    dates: Dates;
}

/** The days whose numbers can be compared: buy clicks were first saved on 1 December. */
export const CLICKS_SINCE = '2026-12-01';

const SHOP_COLOURS: Record<string, string> = { Amazon: '#ff9900', AliExpress: '#e62e04' };
/** Shops keep their own colour everywhere; any other shop is grey. */
export const shopColour = (s: string) => SHOP_COLOURS[s] ?? '#a1a1aa';

/** Shops in one order: Amazon, AliExpress, then the rest. */
export const shopOrder = (names: Iterable<string>) => {
    const rest = new Set(names);
    rest.delete('Amazon'); rest.delete('AliExpress');
    return ['Amazon', 'AliExpress', ...rest];
};

export const GREY = '#5b5b66';
