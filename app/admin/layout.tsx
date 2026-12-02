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
  return <AdminShell>{children}</AdminShell>;
}
