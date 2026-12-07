import { redirect } from 'next/navigation';

/* Buy clicks moved into Insights (owner, 2026-12-07). Old links, ?day= included, land there. */

export const dynamic = 'force-dynamic';

export default async function RevenueAdminPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
    const { day } = await searchParams;
    redirect(typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) ? `/admin/insights?day=${day}` : '/admin/insights');
}
