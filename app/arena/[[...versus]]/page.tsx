export const revalidate = false;
export const dynamic = 'force-static';
// Pairs outside the generated list still render on first request and are then cached.
export const dynamicParams = true;

import { permanentRedirect } from 'next/navigation';
import { supabaseAnon } from '../../../lib/supabase/anon';
import { fetchArenaPairs } from '../../../lib/arena/pairs';
import { INDEXABLE_ARENA_PAIRS, INDEXABLE_ARENA_SIDES, pairKey } from '../../../lib/arena/indexable';
import { parseToken, splitVersus, buildArenaToken } from '../../../lib/arena/resolve';
import { normalizeVariant, unwrapRelation } from '../../../lib/normalize';
import ArenaPage, { type ArenaSide } from '../../../components/arena-v2/ArenaPage';
import ArenaHub from '../../../components/arena-v2/ArenaHub';
import type { PickerConsole } from '../../../components/arena-v2/DevicePicker';

/* Prebuild only the curated comparisons (the sitemap set in lib/arena/indexable.ts).
 *
 * This used to prebuild every pair from pairs.ts, ~750 pages, which made each deployment
 * around 1 GB and filled the team's 10 GB deployment storage after a handful of preview
 * builds. The other pairs are unchanged for visitors and search engines: dynamicParams is
 * on, so the first request renders the page and it is cached from then on. Their
 * indexability is still decided by isIndexablePair below. */
export async function generateStaticParams() {
    // The bare hub, then one entry per curated pair.
    return [{ versus: [] as string[] }, ...Array.from(INDEXABLE_ARENA_PAIRS, pair => ({ versus: [pair] }))];
}

async function isIndexablePair(key: string): Promise<boolean> {
    if (INDEXABLE_ARENA_PAIRS.has(key)) return true;
    if (key.includes('~')) return false;
    return (await fetchArenaPairs()).includes(key);
}

export async function generateMetadata({ params }: { params: Promise<{ versus?: string[] }> }) {
    const { versus } = await params;

    // Link preview cards are drawn by app/og/vs/[pair] (an opengraph-image file cannot
    // live under this optional catch-all).
    const ogImage = (key: string) => [{ url: `/og/vs/${key}`, width: 1200, height: 630, alt: 'Two handhelds compared head to head' }];
    const hubTitle = 'Arena VS | Compare Any Two Handhelds | The Retro Circuit';
    const hubDescription = 'Pick any two retro handhelds and compare them head-to-head. Specs, performance, price, and emulation targets.';
    const hub = {
        title: hubTitle,
        description: hubDescription,
        alternates: { canonical: '/arena' },
        openGraph: { title: hubTitle, description: hubDescription, images: ogImage('hub') },
        twitter: { card: 'summary_large_image' as const, title: hubTitle, description: hubDescription, images: [`/og/vs/hub`] },
    };
    if (!versus || versus.length === 0) return hub;

    const parts = splitVersus(versus[0]);
    if (!parts) return hub;

    // Resolving here as well as in the page means a legacy hyphen URL canonicalises onto
    // the `~` form rather than declaring itself canonical, so the two do not compete.
    const { data: index } = await supabaseAnon
        .from('consoles')
        .select('slug, name, manufacturer:manufacturer(name)')
        .eq('status', 'published');
    const rows = (index ?? []) as any[];
    const slugSet = new Set(rows.map(r => r.slug));
    const nameOf = new Map(rows.map(r => {
        const mfg = unwrapRelation<any>(r.manufacturer);
        return [r.slug, [mfg?.name, r.name].filter(Boolean).join(' ')];
    }));

    const sides = parts.map(tok => {
        const parsed = parseToken(tok, slugSet);
        if (!parsed) return { token: tok, label: tok.replace(/[-~]/g, ' ').trim() };
        const base = nameOf.get(parsed.consoleSlug) ?? parsed.consoleSlug.replace(/-/g, ' ');
        // Configuration slugs are terse ("12256"), so they ride along in parentheses
        // rather than being spelled out as if they were words.
        const label = parsed.variantSlug ? `${base} (${parsed.variantSlug.replace(/-/g, ' ')})` : base;
        return { token: buildArenaToken(parsed.consoleSlug, parsed.variantSlug), label };
    });

    const [a, b] = sides;
    const sameDevice = parts.length === 2
        && parseToken(parts[0], slugSet)?.consoleSlug === parseToken(parts[1], slugSet)?.consoleSlug;

    const title = sameDevice
        ? `${a.label} vs ${b.label}: which configuration to buy | The Retro Circuit`
        : `${a.label} vs ${b.label} | The Retro Circuit`;
    const description = sameDevice
        ? `Two configurations of the same device compared: what changes between ${a.label} and ${b.label}, and what the step costs.`
        : `Head-to-head spec comparison: ${a.label} vs ${b.label}. Performance, price, and emulation targets.`;

    const canonicalKey = [a.token, b.token].sort().join('-vs-');
    return {
        title,
        description,
        alternates: { canonical: `/arena/${canonicalKey}` },
        // Noindex only what nobody searches for: configuration pairs (`~`) and pairings
        // outside the generated list (pairs.ts). The curated set is always indexable; the
        // rest of the generated pairs stay indexable but are left out of the sitemap.
        ...(await isIndexablePair(canonicalKey) ? {} : { robots: { index: false, follow: true } }),
        openGraph: { title, description, images: ogImage(canonicalKey) },
        twitter: { card: 'summary_large_image' as const, title, description, images: [`/og/vs/${canonicalKey}`] },
    };
}

const label = (brand: string | null | undefined, name: string) =>
    brand && !name.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${name}` : name;

/** One side of the comparison: the console, every configuration (default first), and its
 *  approved shop links. */
async function fetchSide(id: string, variantSlug: string | null): Promise<ArenaSide | null> {
    const { data: c } = await supabaseAnon.from('consoles').select('*, manufacturer:manufacturer(*)').eq('id', id).maybeSingle();
    if (!c) return null;
    const [{ data: vs }, { data: links }] = await Promise.all([
        supabaseAnon.from('console_variants').select('*, emulation_profiles(*), variant_input_profile(*), chip:chips(slug, name, tier, cpu_score, gpu_score, tier_basis)').eq('console_id', c.id),
        supabaseAnon.from('console_links').select('kind, url, approved').eq('console_id', c.id).eq('approved', true),
    ]);
    const variants = (vs ?? []).map((v: any) => normalizeVariant(v)).filter(Boolean) as any[];
    variants.sort((x, y) => Number(!!y.is_default) - Number(!!x.is_default) || (x.price_launch_usd ?? 0) - (y.price_launch_usd ?? 0));
    const chosen = (variantSlug && variants.find((v) => v.slug === variantSlug)) || variants[0];
    const mfg = unwrapRelation<any>(c.manufacturer);
    return {
        slug: c.slug,
        brand: mfg?.name ?? '',
        brandSlug: mfg?.slug ?? null,
        name: c.name,
        label: label(mfg?.name, c.name),
        image: c.image_url ?? chosen?.image_url ?? null,
        variants,
        initialVariant: chosen ? variants.indexOf(chosen) : 0,
        links: links ?? [],
        setupEase: c.setup_ease_score ?? null,
        community: c.community_score ?? null,
        discontinued: c.release_status === 'discontinued',
    };
}

/** Up to three rivals for a console opened from its page ("x-vs-select"): its curated
 *  comparisons first, then the closest handhelds of the same kind, shape, price and year
 *  (the same idea as "Similar handhelds" on the console page). */
async function suggestRivals(slug: string, popular: { a: string; b: string }[], all: PickerConsole[], n = 3): Promise<PickerConsole[]> {
    const bySlug = new Map(all.map((c) => [c.slug, c]));
    const out: string[] = [];
    for (const p of popular) {
        const other = p.a === slug ? p.b : p.b === slug ? p.a : null;
        if (other && bySlug.has(other) && !out.includes(other)) out.push(other);
    }
    if (out.length < n) {
        const { data } = await supabaseAnon
            .from('consoles')
            .select('slug, form_factor, device_category, console_variants(price_launch_usd, release_date, is_default)')
            .eq('status', 'published');
        const rows = (data ?? []).map((r: any) => {
            const vs = (r.console_variants ?? []) as any[];
            const v = vs.find((x) => x.is_default) ?? vs[0] ?? {};
            const price = Number(v.price_launch_usd) >= 20 ? Number(v.price_launch_usd) : null;
            const year = v.release_date ? Number(String(v.release_date).slice(0, 4)) || null : null;
            return { slug: r.slug as string, shape: r.form_factor as string | null, kind: r.device_category as string | null, price, year };
        });
        const me = rows.find((r) => r.slug === slug);
        if (me) {
            const ranked = rows
                .filter((r) => r.slug !== slug && r.kind === me.kind && bySlug.has(r.slug) && !out.includes(r.slug))
                .map((r) => {
                    const shape = r.shape && r.shape === me.shape ? 0 : 1;
                    const gap = me.price && r.price ? Math.abs(r.price - me.price) / me.price : 1;
                    const age = me.year && r.year ? Math.min(Math.abs(r.year - me.year), 6) / 3 : 1;
                    return { slug: r.slug, rank: shape * 1.5 + gap + age };
                })
                .sort((x, y) => x.rank - y.rank);
            for (const r of ranked) { if (out.length >= n) break; out.push(r.slug); }
        }
    }
    return out.slice(0, n).map((s) => bySlug.get(s)!);
}

export default async function ArenaVersusPage({ params }: { params: Promise<{ versus?: string[] }> }) {
    const { versus } = await params;

    const { data: index } = await supabaseAnon
        .from('consoles')
        .select('id, slug, name, image_url, manufacturer:manufacturer(name)')
        .eq('status', 'published')
        .order('name');
    const rows = (index ?? []) as any[];
    const all = rows.map((r) => ({ slug: r.slug as string, label: label(unwrapRelation<any>(r.manufacturer)?.name, r.name), image: (r.image_url ?? null) as string | null }));
    const bySlug = new Map(rows.map((r) => [r.slug as string, r.id as string]));
    const slugSet = new Set(bySlug.keys());

    const popular = INDEXABLE_ARENA_SIDES
        .filter(([x, y]) => bySlug.has(x) && bySlug.has(y))
        .map(([x, y]) => ({ href: `/arena/${pairKey(x, y)}`, a: x, b: y }));

    const parts = versus?.[0] ? splitVersus(versus[0]) : null;
    const [pa, pb] = parts ? parts.map((t) => parseToken(t, slugSet)) : [null, null];

    // One comparison, one URL: a reversed pair goes to the sorted order. The curated pairs
    // already get a real 308 from next.config.mjs; this catches every other pair without
    // running middleware on each /arena request (that cost Fluid CPU on every bot hit).
    if (parts && pa && pb && [...parts].sort()[0] !== parts[0]) {
        permanentRedirect(`/arena/${[...parts].sort().join('-vs-')}`);
    }

    // "x-vs-select" (from a console page's Compare button) opens the picker with x chosen.
    if (!pa || !pb) {
        const known = [pa, pb].find((p) => p && bySlug.has(p.consoleSlug));
        const first = known ? all.find((c) => c.slug === known.consoleSlug) ?? null : null;
        const suggested = first ? await suggestRivals(first.slug, popular, all) : [];
        return <ArenaHub consoles={all} popular={popular.slice(0, 12)} first={first} suggested={suggested} />;
    }

    const [a, b] = await Promise.all([pa, pb].map((p) => (bySlug.has(p.consoleSlug) ? fetchSide(bySlug.get(p.consoleSlug)!, p.variantSlug ?? null) : null)));
    if (!a || !b) return <ArenaHub consoles={all} popular={popular.slice(0, 12)} />;

    // Other comparisons with either device first, then the rest of the curated list.
    const isThis = (p: { a: string; b: string }) => new Set([p.a, p.b, a.slug, b.slug]).size === 2;
    const involving = popular.filter((p) => !isThis(p) && [p.a, p.b].some((s) => s === a.slug || s === b.slug));
    const related = [...involving, ...popular.filter((p) => !isThis(p) && !involving.includes(p))].slice(0, 8);

    return <ArenaPage a={a} b={b} consoles={all} related={related} />;
}
