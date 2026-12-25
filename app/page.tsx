export const revalidate = false;

import LandingPage from '@/components/landing/ideas/IdeasPage';

export const metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  return <LandingPage />;
}
