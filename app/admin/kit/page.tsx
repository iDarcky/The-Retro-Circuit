import KitPreview from '@/components/admin/kit/KitPreview';

export const metadata = { title: 'Parts kit | Admin' };

/** The admin parts kit on a pretend console. Admin-only like every /admin route (proxy.ts). */
export default function AdminKitPage() {
    return <KitPreview />;
}
