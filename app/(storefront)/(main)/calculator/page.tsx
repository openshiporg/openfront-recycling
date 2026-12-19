import CalculatorPage from '@/features/storefront/screens/CalculatorPage';
import { yardParam } from '@/features/storefront/lib/yard';
type SP = Promise<Record<string, string | string[] | undefined>>;
export const metadata = { title: 'Scrap calculator' };
export default async function Page({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  return <CalculatorPage yard={yardParam(sp.yard)} />;
}
