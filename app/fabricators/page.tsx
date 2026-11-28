import { fetchPublicManufacturers } from '../actions/manufacturers';
import { fetchVaultConsoles } from '../actions/consoles';
import type { ConsoleDetails, Manufacturer } from '../../lib/types';
import { brandColor, brandTagline } from '../../lib/brand/theme';
import { PageHeader } from '../../components/ds';
import BrandGrid, { type BrandRow } from '../../components/fabricator/BrandGrid';

export const revalidate = false;

export const metadata = {
  title: { absolute: 'Retro Handheld Manufacturers & Brands | The Retro Circuit' },
  description: 'Browse all retro handheld manufacturers and modders. Explore their full device catalogues and specs.',
  alternates: { canonical: '/fabricators' },
};

/** "Minato City, Tokyo, Japan" -> "Japan"; the country is the last part. */
const originOf = (c?: string | null) => (c ? c.split(',').pop()!.trim() || null : null);

export default async function FabricatorsPage() {
    let brands: Manufacturer[] = [];
    let consoles: ConsoleDetails[] = [];
    try { [brands, consoles] = await Promise.all([fetchPublicManufacturers(), fetchVaultConsoles()]); } catch (e) { console.warn('Build Warning: fabricators', e); }

    const counts = new Map<string, number>();
    for (const c of consoles) {
        const id = (c as any).manufacturer_id ?? c.manufacturer?.id;
        if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const rows: BrandRow[] = brands.map((b) => ({
        key: b.id,
        href: `/fabricators/${b.slug}`,
        name: b.name,
        tagline: brandTagline(b.description),
        count: counts.get(b.id) ?? 0,
        color: brandColor(b.name, (b as any).brand_color),
        logo: b.image_url ?? null,
        origin: originOf(b.country),
    }));

    return (
        <main data-page="fabricators" className="bg-surface-page min-h-screen text-fg pb-24">
            <div className="px-5 md:px-12">
                <div className="max-w-[1400px] mx-auto">
                    <PageHeader lead="Fabricator" accent="Archives" subtitle="Every brand behind the handhelds, from big names to garage makers." />
                    <div className="border-t border-line pt-6">
                        <BrandGrid brands={rows} />
                    </div>
                </div>
            </div>
        </main>
    );
}
