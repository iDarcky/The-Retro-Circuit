import { fetchVaultConsoles } from '../../app/actions';
import { siteConfig } from '../../config/site';
import { fetchConsoleAndVariantCounts } from '../../app/actions/consoles';
import BrowseView, { type BrowseDevice } from '../../components/browse-v2/BrowseView';
import type { ConsoleDetails } from '../../lib/types';
import Link from '../../components/ui/HoverPrefetchLink';
import { FACETS, fetchFacetValues } from '../../lib/config/facets';
import { FACET_NAME } from '../../components/console/FacetLanding';
import { Band, Look, Section } from '../../components/look/Look';
import Mascots from '../../components/look/Mascots';
import { h3, inlineLink } from '../../components/look/styles';

export async function generateMetadata() {
  // Use the anonymous client (via the shared action) so this page stays fully static.
  // Reading cookies here (server client) would silently force the whole route dynamic.
  const { consoles: consoleCount, variants: variantCount } = await fetchConsoleAndVariantCounts();

  const numConsoles = consoleCount || 64;
  const numVariants = variantCount || 133;

  return {
    title: 'Console Vault | All Retro Handhelds | The Retro Circuit',
    description: `Browse, filter, and sort every retro handheld console in the database. ${numConsoles} consoles, ${numVariants} hardware variants.`,
    alternates: { canonical: `${siteConfig.url}/consoles` },
  };
}


export const revalidate = false;

function toDevice(c: ConsoleDetails): BrowseDevice {
    const s: any = c.specs || {};
    const price = Number(s.price_launch_usd) || null;
    const released = s.release_date ? new Date(s.release_date).getTime() : undefined;
    return {
        slug: c.slug,
        name: c.name,
        brand: c.manufacturer?.name ?? null,
        image: c.image_url ?? null,
        shape: c.form_factor ?? null,
        price: price && price >= 20 ? Math.round(price) : null,
        chip: s.soc_name ?? null,
        screen: s.screen_size_inch ?? null,
        os: s.os_family ?? null,
        kind: c.device_category ?? null,
        year: s.release_date ? String(s.release_date).slice(0, 4) : null,
        released: Number.isFinite(released) ? released : undefined,
    };
}

export default async function ConsoleVaultPage() {
  let allConsoles: any[] = [];

  try {
    allConsoles = await fetchVaultConsoles();
  } catch (error) {
    console.warn('Build Warning: Failed to fetch console vault data. Returning empty state.', error);
    // Fallback is empty arrays, allowing build to complete
  }

  // "Browse by": the chip, OS and chip-maker pages, so they are reachable from the site
  // and not only from search. Most populous first.
  const facetGroups = await Promise.all(FACETS.map(async (f) => ({ f, values: (await fetchFacetValues(f)).slice(0, 14) })));

  return (
    <Look page="vault" tone="cyan">
      <Band
        wide
        title="Console Vault"
        lead="Every retro handheld, with specs, prices and emulation results."
        art={<Mascots kinds={['emulation', 'legacy', 'pc_gaming', 'fpga']} />}
      />

      <BrowseView devices={(allConsoles as ConsoleDetails[]).filter((c) => c.slug).map(toDevice)} />

      {facetGroups.some((g) => g.values.length > 0) && (
        <Section id="browse-by" title="Browse by" wide className="!pb-16 lg:!pb-24">
          <div className="grid lg:grid-cols-3 border-t border-line lg:border-l lg:border-b">
            {facetGroups.filter((g) => g.values.length > 0).map(({ f, values }) => (
              <div key={f.slug} className="py-5 border-b border-line lg:border-b-0 lg:border-r lg:p-6">
                <h3 className={h3}>{FACET_NAME[f.slug] ?? f.label}</h3>
                <ul className="mt-2 flex flex-wrap gap-x-5">
                  {values.map((v) => (
                    <li key={v.param}>
                      <Link href={`/consoles/${f.slug}/${v.param}`} className={`${inlineLink} inline-block py-[9px]`}>{v.label}</Link>
                      <span className="ml-1.5 text-fg-secondary tabular-nums">{v.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      )}
    </Look>
  );
}
