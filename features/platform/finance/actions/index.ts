'use server';

import { platformRequest } from '@/features/platform/lib/platformRequest';
import { act, bad, dollars, need, text, type Fields } from '@/features/platform/lib/act';
import type { InvoiceRow, PaymentRow, RefundRow, SettlementPayout, SettlementRow } from '../types';

const PATH = '/dashboard/platform/finance';
const PATHS = [PATH, '/dashboard/platform/accounts', '/dashboard/platform/cashier'];
const PER_PAGE = 50;

export async function getSettlements(status: string, page: number) {
  return platformRequest<{ settlements: SettlementRow[]; settlementsCount: number }>(`
    query FinanceSettlements($where: SettlementWhereInput!, $take: Int!, $skip: Int!) {
      settlements(where: $where, orderBy: [{ createdAt: desc }], take: $take, skip: $skip) {
        id number status periodStart periodEnd ticketTotalCents chargeTotalCents donationTotalCents netCents ticketsCount chargesCount voidReason approvedAt paidAt createdAt
        account { id name } payout { id status method checkNumber transferReference } invoice { id number status }
      }
      settlementsCount(where: $where)
    }`, { where: { status: { equals: status } }, take: PER_PAGE, skip: (page - 1) * PER_PAGE });
}

export async function getInvoices(status: string, page: number) {
  const where = status === 'open' ? { status: { in: ['open', 'partially_paid'] } } : { status: { equals: status } };
  return platformRequest<{ invoices: InvoiceRow[]; invoicesCount: number }>(`
    query FinanceInvoices($where: InvoiceWhereInput!, $take: Int!, $skip: Int!) {
      invoices(where: $where, orderBy: [{ createdAt: desc }], take: $take, skip: $skip) {
        id number kind status totalCents paidCents refundedCents dueOn createdAt voidReason
        account { id name } seller { id firstName lastName } lines { id description amountCents }
      }
      invoicesCount(where: $where)
    }`, { where, take: PER_PAGE, skip: (page - 1) * PER_PAGE });
}

export async function getPayments(page: number) {
  return platformRequest<{ payments: PaymentRow[]; paymentsCount: number; refunds: RefundRow[] }>(`
    query FinancePayments($take: Int!, $skip: Int!) {
      payments(orderBy: [{ receivedAt: desc }], take: $take, skip: $skip) {
        id method amountCents refundedCents reference status receivedAt
        invoice { id number account { id name } seller { firstName lastName } }
      }
      paymentsCount
      refunds(orderBy: [{ createdAt: desc }], take: 50) { id amountCents reason status failureMessage createdAt payment { id method invoice { number } } createdBy { name } }
    }`, { take: PER_PAGE, skip: (page - 1) * PER_PAGE });
}

export async function getSettlementPayouts() {
  return platformRequest<{ settlementPayouts: SettlementPayout[] }>(`query FinancePayouts { settlementPayouts { payoutId settlementId settlementNumber accountId accountName amountCents createdAt } }`);
}

export async function getFinanceCounts() {
  return platformRequest<{ drafts: number; open: number }>(`query FinanceCounts { drafts: settlementsCount(where: { status: { equals: "draft" } }) open: invoicesCount(where: { status: { in: ["open", "partially_paid"] } }) }`);
}

export async function approveSettlementAction(f: Fields) {
  return act(`mutation Approve($id: ID!, $key: String) { approveSettlement(settlementId: $id, idempotencyKey: $key) { id status } }`, { id: need(f.settlementId), key: text(f.idempotencyKey, 200) }, PATHS);
}

export async function voidSettlementAction(f: Fields) {
  const reason = need(f.reason, 500);
  if (reason.length < 3) return bad('Give a reason.');
  return act(`mutation VoidSettlement($id: ID!, $reason: String!, $key: String) { voidSettlement(settlementId: $id, reason: $reason, idempotencyKey: $key) { id status } }`, { id: need(f.settlementId), reason, key: text(f.idempotencyKey, 200) }, PATHS);
}

export async function paySettlementAction(f: Fields) {
  const method = need(f.method);
  const reference = need(f.reference, 120);
  if (!['check', 'transfer'].includes(method)) return bad('Choose check or transfer.');
  if (!reference) return bad(method === 'check' ? 'Enter the check number.' : 'Enter the bank transfer reference.');
  return act(`mutation PaySettlement($id: ID!, $method: String!, $check: String, $ref: String, $key: String) { payPayout(payoutId: $id, method: $method, checkNumber: $check, transferReference: $ref, idempotencyKey: $key) { id status } }`,
    { id: need(f.payoutId), method, check: method === 'check' ? reference : undefined, ref: method === 'transfer' ? reference : undefined, key: text(f.idempotencyKey, 200) }, PATHS);
}

export async function recordPaymentAction(f: Fields) {
  const amount = dollars(f.amount);
  const method = need(f.method);
  const reference = need(f.reference, 120);
  if (!amount) return bad('Enter the amount received.');
  if (!['check', 'ach', 'wire'].includes(method)) return bad('Choose check, ACH or wire. Cash is taken at the cashier window.');
  if (!reference) return bad('Enter the check number or payment reference.');
  return act(`mutation RecordPayment($id: ID!, $method: String!, $amount: Int!, $ref: String, $key: String!) { recordInvoicePayment(invoiceId: $id, method: $method, amountCents: $amount, reference: $ref, idempotencyKey: $key) { id } }`,
    { id: need(f.invoiceId), method, amount, ref: reference, key: need(f.idempotencyKey) }, PATHS);
}

export async function voidInvoiceAction(f: Fields) {
  const reason = need(f.reason, 500);
  if (reason.length < 3) return bad('Give a reason.');
  return act(`mutation VoidInvoice($id: ID!, $reason: String!, $key: String) { voidInvoice(invoiceId: $id, reason: $reason, idempotencyKey: $key) { id status } }`, { id: need(f.invoiceId), reason, key: text(f.idempotencyKey, 200) }, PATHS);
}

export async function refundPaymentAction(f: Fields) {
  const amount = dollars(f.amount);
  const reason = need(f.reason, 500);
  if (!amount) return bad('Enter the amount to refund.');
  if (reason.length < 3) return bad('Give a reason for the refund.');
  const r = await act(`mutation Refund($id: ID!, $amount: Int!, $reason: String!, $key: String!) { refundPayment(paymentId: $id, amountCents: $amount, reason: $reason, idempotencyKey: $key) { id status failureMessage } }`,
    { id: need(f.paymentId), amount, reason, key: need(f.idempotencyKey) }, PATHS);
  const refund = r.ok ? (r.data as { refundPayment: { status: string; failureMessage: string } | null }).refundPayment : null;
  // A refusal by the card provider is recorded as a failed refund; no money moved, so another try is safe.
  if (refund?.status === 'failed') return bad(`The card provider refused the refund. ${refund.failureMessage || ''}`.trim());
  return r;
}
