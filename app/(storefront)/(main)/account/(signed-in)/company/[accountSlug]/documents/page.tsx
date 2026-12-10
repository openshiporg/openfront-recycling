import { CompanyDocumentsPage, DOCUMENT_KINDS } from '@/features/storefront/screens/company/CompanyExtraPages';
export const metadata = { title: 'Documents and certificates' };
export default async function Page({ params, searchParams }: { params: Promise<{ accountSlug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ accountSlug }, sp] = await Promise.all([params, searchParams]);
  const k = Array.isArray(sp.kind) ? sp.kind[0] : sp.kind;
  return <CompanyDocumentsPage slug={accountSlug} kind={k && Object.hasOwn(DOCUMENT_KINDS, k) ? k : null} />;
}
