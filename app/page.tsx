export const revalidate = false;

import LandingPage from '@/components/landing/LandingPage';

export const metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  return <LandingPage />;
}
