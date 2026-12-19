import PricesPage from '@/features/storefront/screens/PricesPage';
import { yardParam } from '@/features/storefront/lib/yard';
type SP = Promise<Record<string, string | string[] | undefined>>;
export const metadata = { title: 'Today’s prices' };
export default async function Page({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  return <PricesPage yard={yardParam(sp.yard)} />;
}
