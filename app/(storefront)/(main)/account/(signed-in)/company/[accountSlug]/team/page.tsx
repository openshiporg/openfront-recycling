import { CompanyTeamPage } from '@/features/storefront/screens/company/CompanyExtraPages';
export const metadata = { title: 'Team' };
export default async function Page({ params }: { params: Promise<{ accountSlug: string }> }) {
  const { accountSlug } = await params;
  return <CompanyTeamPage slug={accountSlug} />;
}
