import { cache } from 'react';
import { siteConfig } from '../../../config/site';
import { notFound } from 'next/navigation';
import { supabaseAnon } from '../../../lib/supabase/anon';
import { ConsoleDetails } from '../../../lib/types';
import BrandPage, { type BrandStats } from '../../../components/fabricator/BrandPage';
import type { CardDevice } from '../../../components/browse-v2/DeviceCard';
import type { BrandCardProps } from '../../../components/fabricator/BrandCard';
import { fetchVaultConsoles } from '../../../app/actions/consoles';
import { brandColor, brandGradient, brandTagline } from '../../../lib/brand/theme';
import { fetchPublicManufacturers } from '../../../app/actions/manufacturers';
import { defaultVariantOf } from '../../../lib/normalize';

export const revalidate = false;

/**
 * Memoized per request so generateMetadata and the page body share one lookup
 * instead of querying the same brand twice — the pattern `/consoles/[slug]`
 * already uses. Two separate lookups can also disagree about whether the brand
 * exists, which is how the metadata and the body ended up failing differently.
 */
const resolveBrand = cache(async (slug: string) => {
    const { data } = await supabaseAnon
        .from('manufacturer')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
    return data;
});

export async function generateStaticParams() {
  const fabricators = await fetchPublicManufacturers();
  return fabricators.map((f) => ({ slug: f.slug }));
}

/** "A, B and C" */
const listOf = (names: string[]) =>
    names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/* The meta description Google shows under the title. It used to be the same empty line on
 * every brand ("Explore the complete hardware archive of X"). Now it says what the page
 * has: how many devices, the newest few releases by name, then the brand's own tagline if it fits. */
async function brandMetaDescription(brandId: string, name: string, about?: string | null): Promise<string> {
    const { data } = await supabaseAnon
        .from('consoles')
        .select('name, variants:console_variants(release_date)')
        .eq('manufacturer_id', brandId)
        .eq('status', 'published');
    // Newest releases first, so the description names what people are searching for now.
    const released = (c: any) => ((c.variants ?? []) as { release_date: string | null }[])
        .map((v) => v.release_date ?? '').sort().pop() ?? '';
    const names = (data ?? [])
        .slice()
        .sort((a: any, b: any) => released(b).localeCompare(released(a)))
        .map((c: any) => c.name as string);
    const count = names.length;
    const named = listOf(names.slice(0, 3).map((n) => `${name} ${n}`));
    const lead = count === 0
        ? `${name} handhelds: specs, prices and emulation performance.`
        : count <= 3
            ? `${name} handhelds: specs, prices and emulation for the ${named}.`
            : `${name} handhelds compared: specs, prices and emulation for ${count} devices, including the ${named}.`;
    const tagline = brandTagline(about);
    const full = tagline ? `${lead} ${tagline}` : lead;
    return full.length <= 160 ? full : lead;
}

type Props = {
  params: Promise<{ slug: string }>
};

export async function generateMetadata(props: Props) {
    try {
        const params = await props.params;
        const profile = await resolveBrand(params.slug);
        const titleName = profile?.name || decodeURIComponent(params.slug);
        const description = profile?.id ? await brandMetaDescription(profile.id, titleName, profile.description) : null;

        return {
            title: `${titleName} Handheld History | The Retro Circuit`,
            description: description ?? `${titleName} handhelds: specs, prices and emulation performance.`,
            alternates: {
                canonical: `/fabricators/${params.slug}`,
            },
            // A brand with no description is a heading over a one-item list, which Google
            // reported as a soft 404 (game-kiddy). Kept out of the index until it has copy.
            ...(profile?.description?.trim() ? {} : { robots: { index: false, follow: true } }),
        };
    } catch (e) {
        return { title: 'Fabricator Archive | The Retro Circuit' };
    }
}

const OS_LABEL: Record<string, string> = { android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS', proprietary: 'Own OS' };
const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);
const priceOf = (s: any): number | null => {
    const p = Number(s?.price_launch_usd || s?.price_avg_usd) || null;
    return p && p >= 20 ? Math.round(p) : null;
};
/** Count values, most common first: [["Android", 9], ["Linux", 4]]. */
function tally(values: (string | null | undefined)[]): [string, number][] {
    const n = new Map<string, number>();
    for (const v of values) if (v) n.set(v, (n.get(v) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]);
}
function statsOf(list: ConsoleDetails[]): BrandStats {
    const sp = (c: ConsoleDetails): any => c.specs || {};
    const prices = list.map((c) => priceOf(sp(c))).filter((p): p is number => !!p).sort((a, b) => a - b);
    const years = list.map((c) => Number(String(sp(c).release_date ?? '').slice(0, 4))).filter((y) => y > 1970);
    return {
        count: list.length,
        priceLo: prices.length ? prices[0] : null,
        priceHi: prices.length ? prices[prices.length - 1] : null,
        priceMedian: prices.length ? prices[Math.floor((prices.length - 1) / 2)] : null,
        firstYear: years.length ? Math.min(...years) : null,
        lastYear: years.length ? Math.max(...years) : null,
        shapes: tally(list.map((c) => (c.form_factor ? cap(String(c.form_factor)) : null))),
        systems: tally(list.map((c) => { const o = sp(c).os_family; return o ? (OS_LABEL[o] ?? cap(o)) : null; })),
        chips: tally(list.map((c) => sp(c).soc_name)),
    };
}

export default async function FabricatorDetailPage(props: Props) {
    const params = await props.params;
    const slug = params.slug;

    const profile = await resolveBrand(slug);
    if (!profile) notFound();

    let consoles: ConsoleDetails[] = [];

    const { data, error } = await supabaseAnon
        .from('consoles')
        // Named columns, not `*`. The variant table is 112 columns wide and this page
        // reads six of them, so `console_variants(*)` pulled roughly 60k discarded
        // values per build across the catalogue. Narrowing a select breaks silently — a
        // field just vanishes from the render — so this list is a superset of every
        // property FabricatorDetailClient touches, checked by enumerating them: the
        // component has no dynamic `variant[key]` access, so the surface is closed.
        .select(`
            id, name, slug, image_url, is_featured, form_factor,
            manufacturer:manufacturer(*),
            variants:console_variants(
                id, variant_name, is_default, image_url, display_type,
                price_launch_usd, price_avg_usd, release_date, release_date_precision,
                os_family, soc_name, screen_size_inch
            )
        `)
        .eq('manufacturer_id', profile.id)
        .eq('status', 'published');

    if (error) {
        // A brand with no listable hardware still has a profile worth rendering, so
        // this degrades to an empty grid rather than taking down the whole page.
        console.error('[FabricatorPage] Console Fetch Error:', error.message);
    }

    // Backfill the card fields from the default configuration. The release date used
    // for ordering lives on the variant, not the console, which is why the sort below
    // cannot move into SQL.
    consoles = ((data as any) || []).map((c: any) => {
        const defaultVar = defaultVariantOf<any>(c.variants);
        if (!c.image_url && defaultVar?.image_url) c.image_url = defaultVar.image_url;
        if (!c.release_date && defaultVar?.release_date) c.release_date = defaultVar.release_date;
        c.specs = defaultVar;
        return c;
    });

    // Newest first, with undated hardware at the top: an entry with no release date is
    // an announced-but-unshipped device, which belongs above everything already out.
    // The previous comparator coerced a null date to epoch 0, so those sorted to the
    // bottom instead — the opposite of what its own comment claimed.
    consoles.sort((a, b) => {
        const dateA = a.specs?.release_date ? new Date(a.specs.release_date).getTime() : Infinity;
        const dateB = b.specs?.release_date ? new Date(b.specs.release_date).getTime() : Infinity;
        return dateB - dateA;
    });

    const brandName = profile.name;
    const devices: CardDevice[] = consoles.map((c) => {
        const sp: any = c.specs || {};
        const p = priceOf(sp);
        return {
            slug: c.slug, name: c.name, brand: brandName, image: c.image_url ?? null,
            shape: c.form_factor ?? null, price: p, chip: sp.soc_name ?? null,
            screen: sp.screen_size_inch ?? null, os: sp.os_family ?? null,
            year: sp.release_date ? String(sp.release_date).slice(0, 4) : null,
        };
    });
    const stats = statsOf(consoles);

    // Similar brands: same main system and a close typical price, worked out here so the
    // page stays static. Uses the published catalogue, so empty brands never show.
    let similar: BrandCardProps[] = [];
    try {
        const [brands, all] = await Promise.all([fetchPublicManufacturers(), fetchVaultConsoles()]);
        const byBrand = new Map<string, ConsoleDetails[]>();
        for (const c of all) {
            const id = (c as any).manufacturer_id ?? c.manufacturer?.id;
            if (id) byBrand.set(id, [...(byBrand.get(id) ?? []), c]);
        }
        const mine = stats.systems[0]?.[0] ?? null;
        similar = brands
            .filter((b) => b.id !== profile.id && (byBrand.get(b.id)?.length ?? 0) > 0)
            .map((b) => {
                const st = statsOf(byBrand.get(b.id)!);
                const sys = st.systems[0]?.[0] ?? null;
                const gap = stats.priceMedian && st.priceMedian ? Math.abs(st.priceMedian - stats.priceMedian) / stats.priceMedian : 1;
                return { b, st, rank: (sys && sys === mine ? 0 : 1.5) + gap - Math.min(st.count, 10) / 50 };
            })
            .sort((x, y) => x.rank - y.rank)
            .slice(0, 4)
            .map(({ b, st }) => ({
                href: `/fabricators/${b.slug}`,
                name: b.name,
                tagline: brandTagline(b.description),
                count: st.count,
                color: brandColor(b.name, (b as any).brand_color),
                logo: b.image_url ?? null,
            }));
    } catch (e) {
        console.warn('[FabricatorPage] similar brands', e);
    }

    // A dedicated tagline column wins; until it exists, the description's first sentence.
    const tagline = ((profile as any).tagline as string | null)?.trim() || brandTagline(profile.description);
    const desc = profile.description?.trim() || null;
    // Don't repeat the tagline as the first line of About.
    const aboutText = desc && tagline && desc.startsWith(tagline) ? desc.slice(tagline.length).trim() || null : desc;
    const origin = profile.country ? profile.country.split(',').pop()!.trim() || null : null;

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Brand",
        "name": profile.name,
        "url": `${siteConfig.url}/fabricators/${profile.slug}`,
        "logo": profile.image_url
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <BrandPage profile={profile} about={aboutText} tagline={tagline} origin={origin} devices={devices} stats={stats} similar={similar} gradient={brandGradient(profile.name, (profile as any).brand_color)} />
        </>
    );
}
