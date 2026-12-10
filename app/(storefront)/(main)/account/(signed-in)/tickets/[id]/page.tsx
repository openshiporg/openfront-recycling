import { TicketPage } from '@/features/storefront/screens/account/TicketsPages';
import { confirmCardReturn } from '@/features/storefront/lib/data/payments';
export const metadata = { title: 'Ticket' };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  await confirmCardReturn(sp);
  return <TicketPage id={id} />;
}
