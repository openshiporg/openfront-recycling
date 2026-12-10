import { CompanyVehiclesPage } from '@/features/storefront/screens/company/CompanyExtraPages';
export const metadata = { title: 'Vehicles' };
export default async function Page({ params }: { params: Promise<{ accountSlug: string }> }) {
  const { accountSlug } = await params;
  return <CompanyVehiclesPage slug={accountSlug} />;
}
