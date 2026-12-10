import { gql } from './client';

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || null;

/**
 * The customer is back from the card provider's page (`?paid=1&payment=<session>`): read the payment
 * back from the provider now, so the invoice or request shows as paid on this very page and the pay
 * button is gone. The signed webhook does the same when the customer never comes back.
 * Returns true while a returned payment is still waiting for the provider to confirm it.
 */
export async function confirmCardReturn(sp: SP): Promise<boolean> {
  if (one(sp.paid) !== '1' || one(sp.cancelled) === '1') return false;
  const id = one(sp.payment);
  if (!id) return true;
  const r = await gql<{ reconcilePaymentSession: { status: string } | null }>(`mutation($id: ID!) { reconcilePaymentSession(paymentSessionId: $id) { status } }`, { id });
  return !(r.ok && r.data.reconcilePaymentSession?.status === 'captured');
}
