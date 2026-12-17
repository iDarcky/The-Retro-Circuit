/** A target tier the budget cannot reach: the Finder offers the tier below or a bigger budget. */
export const checkBudgetConflict = (tier: string | null, budget: string | null) => {
    if (!tier || !budget) return null;

    if (tier === 'modern' && (budget === 'b_under_60' || budget === 'b_60_120')) {
        return {
            tierName: 'Switch/PS3',
            minBudget: 150,
            budgetVal: budget === 'b_under_60' ? 60 : 120,
            lowerTier: '2000s Handhelds (PSP/DS) or PS1/N64',
            lowerTierId: '2000s',
            minRequiredBudgetId: 'b_120_180'
        };
    }

    if (tier === '6thgen' && budget === 'b_under_60') {
        return {
            tierName: 'PS2/GameCube',
            minBudget: 100,
            budgetVal: 60,
            lowerTier: 'PS1/N64 and below',
            lowerTierId: '32bit',
            minRequiredBudgetId: 'b_60_120'
        };
    }

    return null;
};
