import type { Metadata } from 'next';
import AdminShell from '../../components/admin/shell/AdminShell';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Every admin screen sits in the same shell: a collapsible sidebar with the daily jobs
 * and a "More" group for the rest. The shell also owns focus mode, which drops the
 * sidebar and the site chrome so an editor fits a half-width window.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Read at request time on the deployment serving this page: the banner in the shell
  // compares it with /build-id to spot a newer deploy, and a preview (beta) deployment
  // gets a "test copy" bar.
  const buildId = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || 'dev';
  const isPreview = process.env.VERCEL_ENV === 'preview';
  return <AdminShell buildId={buildId} isPreview={isPreview}>{children}</AdminShell>;
}
