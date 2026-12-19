import PriceSheetPage from '@/features/storefront/screens/PriceSheetPage';
import { yardParam } from '@/features/storefront/lib/yard';
type SP = Promise<Record<string, string | string[] | undefined>>;
export const metadata = { title: 'Price sheet' };
export default async function Page({ searchParams }: { searchParams: SP }) {
  const y = (await searchParams).yard;
  return <PriceSheetPage yard={yardParam(y)} />;
}
