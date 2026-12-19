import RulesPage from '@/features/storefront/screens/RulesPage';
import { yardParam } from '@/features/storefront/lib/yard';
type SP = Promise<Record<string, string | string[] | undefined>>;
export const metadata = { title: 'Selling rules' };
export default async function Page({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  return <RulesPage yard={yardParam(sp.yard)} />;
}
