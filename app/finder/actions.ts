'use server';

import { fetchAllConsoles } from '../../app/actions/consoles';
import { calculateConsoleScore, ScoreBreakdown, getDeviceTierLevel } from '../../lib/finder/scoring';
import { isBuyable, meetsMustHaves } from '../../lib/finder/features';
import { pickShops, type BuyTarget } from '../../lib/affiliate';


export interface FinderResultConsole {
    id: string;
    name: string;
    slug: string;
    image_url: string | null;
    form_factor: string | null;
    manufacturer: {
        name: string;
    } | null;
    release_date?: string | null;
    price?: number | null;

    /** Direct affiliate link when the default variant has an ASIN. */
    amazon_asin?: string | null;
    /** Amazon and AliExpress, shown as equal buttons. */
    shops?: BuyTarget[];

    // Match Metadata
    match_label?: string;
    match_reason?: string;
    /** Stable winner flag — do not infer the winner from match_label text. */
    is_winner?: boolean;

    // Scoring Debug/Display
    _score: number;
    _badges: string[];
    _breakdown?: ScoreBreakdown; // Optional for debug
    _relaxed_features?: string[]; // Log relaxed requirements
}


/**
 * Build a personalised "why we picked this" explanation from the score breakdown and the
 * user's own answers, instead of a single generic sentence shared by every device.
 * Ranked by which category actually drove the score.
 */
function buildMatchReason(
    result: { name: string; price?: number | null; form_factor?: string | null; _breakdown?: ScoreBreakdown; _badges: string[] },
    inputs: { profile: string | null; budgetBand: string | null; targetTier: string | null; portabilityPref: string | null; formFactorPref: string | null },
    variant: 'best' | 'performance' | 'upgrade' | 'runnerup'
): string {
    const bd = result._breakdown;
    const reasons: string[] = [];

    const TIER_LABEL: Record<string, string> = {
        '8bit': '8- and 16-bit classics',
        '32bit': 'PS1/N64-era games',
        '2000s': 'PSP and DS libraries',
        '6thgen': 'PS2 and GameCube',
        'modern': 'modern, demanding systems'
    };

    if (bd) {
        // Lead with whichever dimension scored highest — that is genuinely why it won.
        const dims: Array<[string, number]> = [
            [`it handles ${TIER_LABEL[inputs.targetTier || ''] || 'your target systems'} well`, bd.tierFit],
            ['it has headroom to spare on raw power', bd.powerCeiling],
            ['it is easy to pick up and play with no setup work', bd.ease],
            ['it is genuinely portable at this size and weight', bd.portability],
            ['it is strong value for the money', bd.value],
            ['it covers a wide library of systems', bd.library],
        ];
        dims.sort((a, b) => b[1] - a[1]);
        reasons.push(dims[0][0]);
        if (dims[1][1] >= 0.6) reasons.push(dims[1][0]);
    }

    if (inputs.formFactorPref && inputs.formFactorPref !== 'surprise' && result.form_factor) {
        if (result.form_factor.toLowerCase() === inputs.formFactorPref.toLowerCase()) {
            reasons.push(`it is the ${result.form_factor.toLowerCase()} shape you asked for`);
        }
    }

    const prefix =
        variant === 'performance' ? 'Most power per dollar in your range' :
        variant === 'upgrade' ? 'Worth stretching for' :
        variant === 'runnerup' ? 'A close second' :
        'Your best overall match';

    if (reasons.length === 0) return `${prefix} based on your answers.`;

    const body = reasons.length === 1
        ? reasons[0]
        : `${reasons.slice(0, -1).join(', ')} and ${reasons[reasons.length - 1]}`;

    return `${prefix}: ${body}.`;
}

export async function getFinderResults(
    searchParams: Record<string, string>
): Promise<FinderResultConsole[]> {
    try {
        const allConsoles = await fetchAllConsoles();

        if (!allConsoles || allConsoles.length === 0) {
            console.warn('Finder: fetchAllConsoles returned empty array.');
            return [];
        }

        // Extract Inputs
        const inputs = {
            profile: searchParams.profile || 'default',
            toneMode: searchParams.tone_mode || null,
            setupAnswer: searchParams.setup_answer || searchParams.setup || null, // Q6
            budgetBand: searchParams.budget_band || null,
            targetTier: searchParams.target_tier || null,
            portabilityPref: searchParams.portability_pref || searchParams.portability || null,
            formFactorPref: searchParams.form_factor_pref || null,
            features: searchParams.features || null,
            aestheticPref: searchParams.aesthetic_pref || searchParams.aesthetic || null
        };

        // --- BUYABLE ONLY ---
        // Discontinued and unreleased devices cannot be bought new, so they are not a match.
        // This runs first: filtering it last meant a shape plus must-have that only an old
        // device matched (vertical + dual screen = the 2DS) showed that discontinued device
        // alone, instead of looking at other shapes.
        const buyablePool = allConsoles.filter(c => isBuyable(c as any));
        const pool = buyablePool.length > 0 ? buyablePool : allConsoles;

        let filteredConsoles = [...pool];
        let relaxedFeatures: string[] = [];

        // --- Q2: FORM FACTOR HARD CUT ---
        if (inputs.formFactorPref && inputs.formFactorPref !== 'surprise') {
            const temp = filteredConsoles.filter(c => {
                const deviceForm = (c.form_factor || '').toLowerCase();
                const prefForm = inputs.formFactorPref!.toLowerCase();
                return deviceForm === prefForm;
            });
            if (temp.length > 0) {
                filteredConsoles = temp;
            } else {
                relaxedFeatures.push('form_factor');
            }
        }

        // --- Q7: DEALBREAKERS (MUST-HAVES) ---
        // A must-have is a promise: never drop it quietly. If nothing in the chosen
        // shape has it, relax the shape instead and keep the must-have.
        if (inputs.features && inputs.features !== 'none') {
            const requested = inputs.features.split(',').map(f => f.trim().toLowerCase()).filter(f => f && f !== 'none');
            const withFeatures = (list: typeof allConsoles) => list.filter(c => meetsMustHaves(c as any, requested));
            const temp = withFeatures(filteredConsoles);
            if (temp.length > 0) {
                filteredConsoles = temp;
            } else {
                const anyShape = withFeatures(pool);
                if (anyShape.length > 0) {
                    filteredConsoles = anyShape;
                    if (!relaxedFeatures.includes('form_factor')) relaxedFeatures.push('form_factor');
                } else {
                    relaxedFeatures.push('features');
                }
            }
        }

        // --- SCORING ---
        // Score everything first. Explicitly type the array to FinderResultConsole[]
        // so that objects in it are known to have optional match_label/match_reason fields.
        const scoredConsoles: FinderResultConsole[] = filteredConsoles.map((consoleItem) => {
            const scoreData = calculateConsoleScore(consoleItem, inputs);
            const price = (consoleItem.specs as any)?.price_launch_usd || null;
            const asin = (consoleItem.specs as any)?.amazon_asin || null;
            // Extract formatted release date or just return the date string if available
            const releaseDate = (consoleItem.specs as any)?.release_date || null;

            return {
                id: consoleItem.id,
                name: consoleItem.name,
                slug: consoleItem.slug,
                image_url: consoleItem.image_url || null,
                form_factor: consoleItem.form_factor || null,
                manufacturer: consoleItem.manufacturer ? { name: consoleItem.manufacturer.name } : null,
                // release_year: consoleItem.release_year, // REMOVED
                release_date: releaseDate,
                price: price,
                amazon_asin: asin,
                shops: pickShops({ asin, name: consoleItem.name, manufacturer: consoleItem.manufacturer?.name, links: (consoleItem as any).links }),
                _score: scoreData.total,
                _badges: scoreData.badges,
                _breakdown: scoreData,
                _relaxed_features: relaxedFeatures.length > 0 ? relaxedFeatures : undefined,
                match_label: undefined,
                match_reason: undefined,
                is_winner: false
            };
        });

        if (scoredConsoles.length === 0) return [];

        // Only recommend devices that actually play what was asked for, when enough do.
        // Without this a $90 device that struggles with PS2 could come second for a PS2 ask.
        if (inputs.targetTier) {
            const capable = scoredConsoles.filter(c => (c._breakdown?.tierFit ?? 0) >= 0.6);
            if (capable.length >= 3) scoredConsoles.splice(0, scoredConsoles.length, ...capable);
        }

        // --- SELECTION LOGIC (Multi-Pass) ---
        const finalSelection: FinderResultConsole[] = [];
        const pickedIds = new Set<string>();

        const getBudgetMultiplier = (price: number | null | undefined, band: string | null) => {
            if (!band) return 1.0;
            // Unknown price is not "in budget": without this, a device with no price
            // (OneXPlayer 3) won "Best performance for budget" on a $120-180 budget.
            if (!price) return 0.05;
            let max = 9999;
            switch (band) {
                case 'b_under_60': max = 60; break;
                case 'b_60_120': max = 120; break;
                case 'b_120_180': max = 180; break;
                case 'b_180_300': max = 300; break;
                case 'b_300_plus': max = 9999; break;
            }
            if (price > max) {
                const overage = (price - max) / max;
                if (overage <= 0.10) return 0.95;
                if (overage <= 0.25) return 0.85;
                if (overage <= 0.50) return 0.70;
                if (overage <= 1.0) return 0.50;
                return 0.10; // Killing penalty
            }
            return 1.0;
        };


        // PASS 1: Best Match (Highest Total Score)
        scoredConsoles.sort((a, b) => b._score - a._score);
        const bestMatch = scoredConsoles[0];

        if (bestMatch) {
            bestMatch.match_label = "Best Match";
            bestMatch.is_winner = true;
            bestMatch.match_reason = buildMatchReason(bestMatch, inputs, 'best');
            finalSelection.push(bestMatch);
            pickedIds.add(bestMatch.id);
        }

        // PASS 2: Best Performance for Budget
        const perfCandidates = [...scoredConsoles]; // Copy

        perfCandidates.sort((a, b) => {
            const getPerfScore = (c: typeof a) => {
                const bd = c._breakdown!;
                const bMult = getBudgetMultiplier(c.price, inputs.budgetBand);
                return (bd.powerCeiling * 0.6 + bd.tierFit * 0.4) * bMult;
            };
            return getPerfScore(b) - getPerfScore(a);
        });

        const perfPick = perfCandidates.find(c => !pickedIds.has(c.id));

        if (perfPick) {
            perfPick.match_label = "Best Performance for Budget";
            perfPick.match_reason = buildMatchReason(perfPick, inputs, 'performance');
            finalSelection.push(perfPick);
            pickedIds.add(perfPick.id);
        }

        // PASS 3: Upgrade Pick (+$50) OR Runner Up
        const remaining = scoredConsoles.filter(c => !pickedIds.has(c.id));

        if (remaining.length > 0) {
            let upgradePick: typeof remaining[0] | null = null;

            if (inputs.budgetBand && inputs.budgetBand !== 'b_300_plus') {
                let maxBudget = 9999;
                switch (inputs.budgetBand) {
                    case 'b_under_60': maxBudget = 60; break;
                    case 'b_60_120': maxBudget = 120; break;
                    case 'b_120_180': maxBudget = 180; break;
                    case 'b_180_300': maxBudget = 300; break;
                }

                const candidates = remaining.filter(c => {
                    if (!c.price) return false;

                    // 1. Budget Constraint
                    const isPriceEligible = c.price > maxBudget && c.price <= maxBudget + 50;
                    if (!isPriceEligible) return false;

                    // 2. Justify Cost Check
                    if (!bestMatch || !bestMatch._breakdown || !c._breakdown) return false;

                    const tierFitGain = c._breakdown.tierFit - bestMatch._breakdown.tierFit;

                    const bestMatchTierLevel = getDeviceTierLevel(bestMatch._breakdown.powerCeiling);
                    const currentTierLevel = getDeviceTierLevel(c._breakdown.powerCeiling);
                    const tierLevelGain = currentTierLevel - bestMatchTierLevel;

                    const isSignificantUpgrade = (tierFitGain >= 0.20) || (tierLevelGain >= 1);

                    return isSignificantUpgrade;
                });

                if (candidates.length > 0) {
                    // Sort by Raw Power (Ceiling) to pick the strongest upgrade
                    candidates.sort((a, b) => (b._breakdown?.powerCeiling || 0) - (a._breakdown?.powerCeiling || 0));
                    upgradePick = candidates[0];
                    upgradePick.match_label = "Upgrade Pick (+$50)";
                    upgradePick.match_reason = buildMatchReason(upgradePick, inputs, 'upgrade');
                }
            }

            if (upgradePick) {
                finalSelection.push(upgradePick);
                pickedIds.add(upgradePick.id);
            } else {
                // Fallback: Runner Up (Next highest Total Score)
                remaining.sort((a, b) => b._score - a._score);
                const runnerUp = remaining[0];
                runnerUp.match_label = "Runner Up";
                runnerUp.match_reason = buildMatchReason(runnerUp, inputs, 'runnerup');
                finalSelection.push(runnerUp);
                pickedIds.add(runnerUp.id);
            }
        }

        // Must-haves can leave nothing that plays the chosen games well (two screens and
        // PS2, say). Say so on the results rather than presenting it as a clean match.
        if (inputs.targetTier && finalSelection.length > 0 && (finalSelection[0]._breakdown?.tierFit ?? 1) < 0.6) {
            relaxedFeatures.push('target_tier');
            for (const r of finalSelection) r._relaxed_features = [...relaxedFeatures];
        }

        return finalSelection;

    } catch (err) {
        console.error('Unexpected Finder Exception:', err);
        return [];
    }
}
