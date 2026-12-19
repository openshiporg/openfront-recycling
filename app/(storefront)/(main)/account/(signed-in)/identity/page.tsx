import { IdentityPage } from '@/features/storefront/screens/account/DetailsPages';
import { setupReturn } from '@/features/storefront/lib/yard';
type SP = Promise<Record<string, string | string[] | undefined>>;
export const metadata = { title: 'Photo ID' };
export default async function Page({ searchParams }: { searchParams: SP }) {
  return <IdentityPage next={setupReturn(await searchParams)} />;
}
