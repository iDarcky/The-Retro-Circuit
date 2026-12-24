import { fetchPublicManufacturers } from '../actions/manufacturers';
import { fetchVaultConsoles } from '../actions/consoles';
import type { ConsoleDetails, Manufacturer } from '../../lib/types';
import { brandTagline } from '../../lib/brand/theme';
import { Band, Look } from '../../components/look/Look';
import PixelScene from '../../components/look/PixelScene';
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
        logo: b.image_url ?? null,
        origin: originOf(b.country),
    }));

    return (
        <Look page="fabricators" tone="mint">
            <Band
                wide
                title="Fabricator Archives"
                lead="Every brand behind the handhelds, from big names to garage makers."
                art={<PixelScene name="factory" />}
            />
            <BrandGrid brands={rows} />
        </Look>
    );
}
