import LegalPage from '../../components/legal/LegalPage';

export const metadata = {
  title: 'Terms of Service | The Retro Circuit',
  description: 'Terms of Service and usage conditions for The Retro Circuit database.',
  robots: { index: false, follow: true },
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return <LegalPage file="terms.md" lead="Terms of" accent="service" page="terms" />;
}
