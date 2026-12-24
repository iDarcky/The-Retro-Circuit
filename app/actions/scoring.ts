'use server';

import { supabaseAnon } from '../../lib/supabase/anon';

/** Price, battery and weight across published emulation handhelds, one row per console
 *  (its default configuration), for the "From the specs" pros and cons. Counting every
 *  configuration would let one brand's six 1 TB variants drag the top quarter up.
 *  Anon client, so console pages stay static. */
export async function fetchSpecPools(): Promise<import('../../lib/scoring/pros-cons').SpecPools> {
    const pools = { prices: [] as number[], batteriesMah: [] as number[], weightsG: [] as number[] };
    try {
        const { data, error } = await supabaseAnon
            .from('console_variants')
            .select('price_launch_usd, battery_capacity_mah, weight_g, console:consoles!inner(status, device_category)')
            .eq('is_default', true)
            .eq('console.status', 'published')
            .eq('console.device_category', 'emulation');
        if (error) throw error;
        for (const row of (data || []) as any[]) {
            const price = Number(row.price_launch_usd);
            if (price > 0) pools.prices.push(price);
            if (Number(row.battery_capacity_mah) > 0) pools.batteriesMah.push(Number(row.battery_capacity_mah));
            if (Number(row.weight_g) > 0) pools.weightsG.push(Number(row.weight_g));
        }
        pools.prices.sort((a, z) => a - z);
        pools.batteriesMah.sort((a, z) => a - z);
        pools.weightsG.sort((a, z) => a - z);
    } catch (e: any) {
        console.error('[API] fetchSpecPools error:', e?.message ?? e);
    }
    return pools;
}
