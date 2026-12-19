import FeesPage from '@/features/storefront/screens/FeesPage';
import { yardParam } from '@/features/storefront/lib/yard';
type SP = Promise<Record<string, string | string[] | undefined>>;
export const metadata = { title: 'Drop-off fees' };
export default async function Page({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  return <FeesPage yard={yardParam(sp.yard)} />;
}
