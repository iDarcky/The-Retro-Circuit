export const revalidate = false;

import HomePage from '@/components/home/HomePage';
import { fetchVaultConsoles } from './actions/consoles';
import { fetchPublicManufacturers } from './actions/manufacturers';

export const metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  const [consoles, brands] = await Promise.all([fetchVaultConsoles(), fetchPublicManufacturers()]);
  return <HomePage consoles={consoles} brands={brands} />;
}
