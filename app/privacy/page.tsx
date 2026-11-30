import LegalPage from '../../components/legal/LegalPage';

export const metadata = {
  title: 'Privacy Policy | The Retro Circuit',
  description: 'Privacy Policy detailing data handling and user privacy practices at The Retro Circuit.',
  robots: { index: false, follow: true },
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return <LegalPage file="privacy.md" lead="Privacy" accent="policy" page="privacy" />;
}
