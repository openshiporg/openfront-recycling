import CheckInPage from '@/features/storefront/screens/CheckInPage';
import { yardParam } from '@/features/storefront/lib/yard';
type SP = Promise<Record<string, string | string[] | undefined>>;
export const metadata = { title: 'Check in online' };
export default async function Page({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  return <CheckInPage yard={yardParam(sp.yard)} />;
}
