import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ProfileView from '../../../components/player/ProfileView';
import ShareLink from '../../../components/player/ShareLink';
import Link from 'next/link';
import { button } from '../../../components/look/styles';
import { fetchHandhelds } from '../../../lib/players/handhelds';
import { handheldIds, publicPlayer } from '../../../lib/players/public';

/* A player's public page. Static: it is built on its first visit and again when the player changes
 * something (app/actions/players.ts), so a shared link costs nothing however many people open it. */
export const dynamic = 'force-static';
export const revalidate = false;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const page = await publicPlayer(decodeURIComponent((await params).name).toLowerCase());
    if (!page) return { title: 'No profile here | The Retro Circuit', robots: { index: false } };
    const n = page.games.length;
    const title = `${page.player.name} | The Retro Circuit`;
    const description = n ? `${n} ${n === 1 ? 'game' : 'games'} beaten on retro handhelds, and what they were played on.` : `The handhelds of ${page.player.name}.`;
    return {
        title,
        description,
        // Out of search engines for now (owner, Dec 2026): a page with two games on it helps nobody there.
        robots: { index: false, follow: true },
        alternates: { canonical: `/u/${page.player.slug}` },
        openGraph: { title, description, url: `/u/${page.player.slug}`, type: 'profile' },
        twitter: { card: 'summary_large_image', title, description },
    };
}

export default async function PublicProfile({ params }: Props) {
    const name = decodeURIComponent((await params).name);
    const slug = name.toLowerCase();
    const page = await publicPlayer(slug);
    if (!page) notFound();
    if (name !== slug) permanentRedirect(`/u/${slug}`);
    return (
        <ProfileView
            {...page}
            handhelds={await fetchHandhelds(handheldIds(page))}
            share={<ShareLink title={`${page.player.name} on The Retro Circuit`} />}
            after={(
                <div className="mt-12 px-6 lg:px-7 py-6 lg:py-[26px] bg-band text-band-ink flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
                    <p className="text-[24px] leading-[1.3] font-bold">What have you beaten, and on what?</p>
                    <Link href="/login?new=1" prefetch={false} className={button.main}>Make your own shelf</Link>
                </div>
            )}
        />
    );
}
