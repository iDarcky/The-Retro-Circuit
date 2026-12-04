import { fetchVaultConsoles } from '../../app/actions';
import { siteConfig } from '../../config/site';
import { fetchConsoleAndVariantCounts } from '../../app/actions/consoles';
import BrowseView, { type BrowseDevice } from '../../components/browse-v2/BrowseView';
import type { ConsoleDetails } from '../../lib/types';
import Link from '../../components/ui/HoverPrefetchLink';
import { FACETS, fetchFacetValues } from '../../lib/config/facets';
import { FACET_NAME } from '../../components/console/FacetLanding';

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
    <>
      <main data-page="vault" className="bg-surface-page min-h-screen text-fg font-sans">
        <BrowseView devices={(allConsoles as ConsoleDetails[]).filter((c) => c.slug).map(toDevice)} />

        {facetGroups.some((g) => g.values.length > 0) && (
          <section id="browse-by" aria-labelledby="browse-by-title" className="max-w-[1400px] mx-auto px-5 md:px-12 pb-20 scroll-mt-24 box-content">
            <h2 id="browse-by-title" className="font-pixel text-ds-title text-fg mb-6 border-t border-line pt-10">Browse by</h2>
            <div className="grid md:grid-cols-3 pl-px pt-px">
              {facetGroups.filter((g) => g.values.length > 0).map(({ f, values }) => (
                <div key={f.slug} className="-ml-px -mt-px bg-surface-card border border-line p-5">
                  <h3 className="font-mono text-ds-label text-fg-muted mb-3">{FACET_NAME[f.slug] ?? f.label}</h3>
                  <ul className="flex flex-wrap gap-2">
                    {values.map((v) => (
                      <li key={v.param}>
                        <Link href={`/consoles/${f.slug}/${v.param}`}
                          className="flex items-baseline gap-2 border border-line px-2.5 py-1.5 text-ds-label text-fg-secondary hover:bg-surface-raised hover:text-fg transition-colors">
                          {v.label}<span className="font-mono text-ds-caption text-fg-muted tabular-nums">{v.count}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
