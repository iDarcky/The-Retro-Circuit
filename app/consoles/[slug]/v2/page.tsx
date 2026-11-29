import { cache } from 'react';
import { notFound } from 'next/navigation';
import { fetchConsoleBySlug } from '../../../../app/actions';
import { fetchSuccessor, fetchVaultConsoles } from '../../../../app/actions/consoles';
import { fetchConsoleImages } from '../../../../app/actions/images';
import { fetchCatalogueStats } from '../../../actions/scoring';
import { getConsoleImage } from '../../../../lib/utils';
import type { ConsoleDetails } from '../../../../lib/types';
import type { CardDevice } from '../../../../components/browse-v2/DeviceCard';
import ConsolePage from '../../../../components/console-v2/ConsolePage';

/* Preview of the rebuilt console page (2026-11-29). Lives beside the real page so the
 * real one stays untouched until the new one is signed off. Not indexed, not in the
 * sitemap, not prebuilt: each preview renders on first visit and then stays static. */

export const revalidate = false;
export const dynamic = 'force-static';
export async function generateStaticParams() { return []; }

type Props = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string) => (await fetchConsoleBySlug(slug, false))?.data ?? null);

export async function generateMetadata(props: Props) {
    const { slug } = await props.params;
    const data = await load(decodeURIComponent(slug));
    return {
        title: data ? `${data.name} (preview) | The Retro Circuit` : 'Preview | The Retro Circuit',
        robots: { index: false, follow: false },
    };
}

const priceOf = (s: any): number | null => {
    const p = Number(s?.price_launch_usd || s?.price_avg_usd) || null;
    return p && p >= 20 ? Math.round(p) : null;
};

function toCard(c: ConsoleDetails): CardDevice {
    const s: any = c.specs || {};
    return {
        slug: c.slug,
        name: c.name,
        brand: c.manufacturer?.name ?? null,
        image: c.image_url ?? null,
        shape: c.form_factor ?? null,
        price: priceOf(s),
        chip: s.soc_name ?? null,
        screen: s.screen_size_inch ?? null,
        os: s.os_family ?? null,
        year: s.release_date ? String(s.release_date).slice(0, 4) : null,
    };
}

/* Four neighbours: same shape first, then closest in price. Worked out here so the
 * browser does not download the whole catalogue to pick four cards. */
function similarTo(c: ConsoleDetails, all: ConsoleDetails[]): CardDevice[] {
    const price = priceOf(c.specs);
    return all
        .filter((o) => o.slug && o.slug !== c.slug)
        .map((o) => {
            const p = priceOf(o.specs);
            const shape = o.form_factor && o.form_factor === c.form_factor ? 0 : 1;
            const gap = price && p ? Math.abs(p - price) / price : 2;
            return { o, rank: shape * 3 + gap };
        })
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 4)
        .map(({ o }) => toCard(o));
}

export default async function ConsolePreviewPage(props: Props) {
    const { slug } = await props.params;
    const data = await load(decodeURIComponent(slug));
    if (!data) notFound();

    const [gallery, catalogueStats, all] = await Promise.all([
        fetchConsoleImages((data as any).id),
        fetchCatalogueStats(),
        fetchVaultConsoles(),
    ]);
    const successor = (data as any).release_status === 'discontinued'
        ? await fetchSuccessor((data as any).manufacturer_id, (data as any).id)
        : null;

    const defaultVariant = data.variants?.find((v) => v.is_default) ?? data.variants?.[0];
    const cover = getConsoleImage({ console: data, variant: defaultVariant });
    const shots = gallery.length
        ? gallery.map((g: any) => ({ id: g.id, url: g.url, alt_text: g.alt_text ?? null }))
        : cover ? [{ id: 'cover', url: cover, alt_text: data.name }] : [];

    return (
        <ConsolePage
            console={data}
            shots={shots}
            pixelFallback={gallery.length === 0 && !!cover}
            catalogueStats={catalogueStats}
            similar={similarTo(data, all)}
            successor={successor}
        />
    );
}
