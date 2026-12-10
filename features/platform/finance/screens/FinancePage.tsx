import Link from 'next/link';
import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { DataTable, Empty, Notice, PageHeader, Pager, PillLink, Readouts, Restricted, Section, StatusCell, StatusTabs, Td, Track, liveStamp, type Tone } from '@/features/platform/lib/ui';
import { getStaffContext } from '@/features/platform/lib/staff';
import { CommandDialog } from '@/features/platform/lib/CommandDialog';
import { dateTimeIn, titleCase as humanize, money } from '@/features/platform/lib/format';
import { approveSettlementAction, getFinanceCounts, getInvoices, getPayments, getSettlementPayouts, getSettlements, paySettlementAction, recordPaymentAction, refundPaymentAction, voidInvoiceAction, voidSettlementAction } from '../actions';

type Props = { searchParams?: Promise<Record<string, string | string[] | undefined>> };
const BASE = '/dashboard/platform/finance';
const TABS = ['settlements', 'invoices', 'payments'] as const;
const SETTLEMENT_STATUS = ['draft', 'approved', 'paid', 'void'];
const INVOICE_STATUS = ['open', 'paid', 'void'];
const tone: Record<string, Tone> = { draft: 'wait', approved: 'info', paid: 'live', void: 'off', open: 'wait', partially_paid: 'wait', succeeded: 'live', pending: 'wait', failed: 'alert', reversed: 'off' };
const KIND: Record<string, string> = { sale: 'Sale', settlement_balance: 'Settlement balance', service: 'Service', fee_ticket: 'Fee ticket' };
const METHODS = [{ value: 'check', label: 'Check' }, { value: 'ach', label: 'ACH' }, { value: 'wire', label: 'Wire' }];
const day = (v: string | null) => (v ? new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '—');
const dollars = (cents: number) => (cents / 100).toFixed(2);

export async function FinancePage({ searchParams }: Props) {
  const params = (await searchParams) || {};
  const breadcrumbs = [{ type: 'link' as const, label: 'Dashboard', href: '/dashboard' }, { type: 'page' as const, label: 'Finance' }];
  const shell = (body: React.ReactNode) => <PageContainer title="Finance" breadcrumbs={breadcrumbs}><div className="flex flex-col gap-6 p-4 md:p-6">{body}</div></PageContainer>;
  const ctx = await getStaffContext();
  if (!ctx.ok) return shell(<Notice tone="alert">{ctx.error}</Notice>);
  if (!ctx.role.canManageFinance) return shell(<Restricted>Your role doesn’t include finance.</Restricted>);

  const tab = (TABS as readonly string[]).includes(String(params.tab)) ? String(params.tab) : 'settlements';
  const statuses = tab === 'invoices' ? INVOICE_STATUS : SETTLEMENT_STATUS;
  const status = statuses.includes(String(params.status)) ? String(params.status) : statuses[0];
  const page = Math.max(1, Number.parseInt(String(params.page || '1'), 10) || 1);
  const href = (t: string, extra: Record<string, string> = {}) => `${BASE}?${new URLSearchParams({ tab: t, ...extra }).toString()}`;
  const [counts, payouts, settlements, invoices, payments] = await Promise.all([
    getFinanceCounts(), getSettlementPayouts(),
    tab === 'settlements' ? getSettlements(status, page) : null,
    tab === 'invoices' ? getInvoices(status, page) : null,
    tab === 'payments' ? getPayments(page) : null,
  ]);
  const toPay = payouts.ok ? payouts.data.settlementPayouts : [];
  const total = settlements?.ok ? settlements.data.settlementsCount : invoices?.ok ? invoices.data.invoicesCount : payments?.ok ? payments.data.paymentsCount : 0;
  const pages = Math.max(1, Math.ceil(total / 50));
  const pager = <Pager label="Pages" page={page} pages={pages} prev={page > 1 ? href(tab, { status, page: String(page - 1) }) : null} next={page < pages ? href(tab, { status, page: String(page + 1) }) : null} />;

  return shell(
    <>
      <PageHeader title="Finance" tone="live" meta={<>Settlements, invoices, payments and refunds for every yard · updated {liveStamp(new Date(), ctx.yards[0]?.timezone)}</>} />
      <Readouts items={[
        { label: 'Settlements to approve', value: counts.ok ? counts.data.drafts : '—', tone: counts.ok && counts.data.drafts ? 'wait' : undefined },
        { label: 'Settlements to pay', value: `${toPay.length} · ${money(toPay.reduce((s, p) => s + p.amountCents, 0))}`, tone: toPay.length ? 'live' : undefined },
        { label: 'Invoices unpaid', value: counts.ok ? counts.data.open : '—', tone: counts.ok && counts.data.open ? 'wait' : undefined },
      ]} />
      <StatusTabs label="Finance" current={tab} hrefFor={(t) => href(t)} tabs={[
        { value: 'settlements', label: 'Settlements', count: counts.ok ? counts.data.drafts : undefined },
        { value: 'invoices', label: 'Invoices', count: counts.ok ? counts.data.open : undefined },
        { value: 'payments', label: 'Payments and refunds' },
      ]} />

      {tab === 'settlements' ? (
        <>
          {toPay.length ? (
            <Section title="Pay approved settlements" tone="live" count={toPay.length}>
              <DataTable label="Settlements to pay" head={[{ label: 'Settlement' }, { label: 'Account' }, { label: 'Amount', className: 'text-right' }, { label: '' }]}>
                {toPay.map((p) => (
                  <tr key={p.payoutId}>
                    <Td>No. {p.settlementNumber ?? '—'}</Td>
                    <Td>{p.accountId ? <Link className="underline-offset-4 hover:underline" href={`/dashboard/platform/accounts/${p.accountId}`}>{p.accountName}</Link> : '—'}</Td>
                    <Td className="text-right font-semibold tabular-nums">{money(p.amountCents)}</Td>
                    <Td className="text-right"><CommandDialog label="Pay" variant="primary" title={`Pay ${money(p.amountCents)} to ${p.accountName || 'the account'}`} moneyScope={`settlement-pay:${p.payoutId}`} fixed={{ payoutId: p.payoutId }} action={paySettlementAction} submitLabel="Record payment"
                      fields={[{ name: 'method', label: 'Paid by', type: 'select', required: true, defaultValue: 'check', options: [{ value: 'check', label: 'Check' }, { value: 'transfer', label: 'Bank transfer' }] }, { name: 'reference', label: 'Check number or transfer reference', required: true }]} /></Td>
                  </tr>
                ))}
              </DataTable>
            </Section>
          ) : null}
          <Section title="Settlements" actions={<Track label="Settlement status">{SETTLEMENT_STATUS.map((s) => <PillLink key={s} size="sm" variant={s === status ? 'primary' : 'flat'} href={href('settlements', { status: s })}><span className="capitalize">{humanize(s)}</span></PillLink>)}</Track>}>
            {!settlements?.ok ? <Notice tone="alert">{settlements?.error}</Notice> : settlements.data.settlements.length ? (
              <DataTable label="Settlements" head={[{ label: 'Status' }, { label: 'Settlement' }, { label: 'Account' }, { label: 'Period' }, { label: 'Tickets', className: 'text-right' }, { label: 'Charges', className: 'text-right' }, { label: 'Net', className: 'text-right' }, { label: '' }]}>
                {settlements.data.settlements.map((s) => (
                  <tr key={s.id}>
                    <Td><StatusCell tone={tone[s.status] || 'off'}>{humanize(s.status)}</StatusCell></Td>
                    <Td className="whitespace-nowrap">No. {s.number ?? '—'}<div className="text-xs text-muted-foreground">{dateTimeIn(s.createdAt, ctx.yards[0]?.timezone)}</div></Td>
                    <Td>{s.account ? <Link className="underline-offset-4 hover:underline" href={`/dashboard/platform/accounts/${s.account.id}`}>{s.account.name}</Link> : '—'}</Td>
                    <Td className="whitespace-nowrap">{day(s.periodStart)} – {day(s.periodEnd)}</Td>
                    <Td className="text-right tabular-nums">{money(s.ticketTotalCents)}<div className="text-xs text-muted-foreground">{s.ticketsCount} {s.ticketsCount === 1 ? "ticket" : "tickets"}</div></Td>
                    <Td className="text-right tabular-nums">{money(s.chargeTotalCents)}<div className="text-xs text-muted-foreground">{s.chargesCount} {s.chargesCount === 1 ? "charge" : "charges"}</div></Td>
                    <Td className="text-right font-semibold tabular-nums">{money(Math.abs(s.netCents))}<div className="text-xs font-normal text-muted-foreground">{s.netCents > 0 ? 'we pay' : s.netCents < 0 ? 'they pay' : 'even'}</div></Td>
                    <Td className="text-right">
                      {s.status === 'draft' ? (
                        <Track>
                          <CommandDialog label="Approve" variant="primary" title={`Approve settlement No. ${s.number}`} moneyScope={`settlement-approve:${s.id}`} fixed={{ settlementId: s.id }} action={approveSettlementAction} submitLabel="Approve"
                            description={s.netCents > 0 ? `This creates a payout of ${money(s.netCents)} to ${s.account?.name}, to pay by check or transfer.` : s.netCents < 0 ? `This creates an invoice of ${money(-s.netCents)} for ${s.account?.name}.` : 'Nothing is owed either way; the settlement closes as paid.'} />
                          <CommandDialog label="Void" variant="flat" title={`Void settlement No. ${s.number}`} fixed={{ settlementId: s.id }} action={voidSettlementAction} submitLabel="Void settlement" description="The tickets and charges go back to be settled again." fields={[{ name: 'reason', label: 'Reason', required: true }]} />
                        </Track>
                      ) : s.status === 'approved' ? (
                        <Track>
                          <span className="text-xs text-muted-foreground">{s.payout ? 'Payout waiting above' : s.invoice ? `Invoice No. ${s.invoice.number} ${humanize(s.invoice.status)}` : ''}</span>
                          <CommandDialog label="Void" variant="flat" title={`Void settlement No. ${s.number}`} fixed={{ settlementId: s.id }} action={voidSettlementAction} submitLabel="Void settlement" description="Allowed only while no money has moved." fields={[{ name: 'reason', label: 'Reason', required: true }]} />
                        </Track>
                      ) : s.status === 'paid' ? <span className="text-xs text-muted-foreground">{s.payout?.checkNumber ? `Check ${s.payout.checkNumber}` : s.payout?.transferReference || (s.invoice ? `Invoice No. ${s.invoice.number}` : '')}{s.paidAt ? ` · ${day(s.paidAt)}` : ''}</span>
                        : <span className="text-xs text-muted-foreground">{s.voidReason}</span>}
                    </Td>
                  </tr>
                ))}
              </DataTable>
            ) : <Empty>{status === 'draft' ? 'No settlement is waiting for approval. Build one from an account’s page.' : `No ${humanize(status)} settlements.`}</Empty>}
            {pager}
          </Section>
        </>
      ) : null}

      {tab === 'invoices' ? (
        <Section title="Invoices" actions={<Track label="Invoice status">{[['open', 'Unpaid'], ['paid', 'Paid'], ['void', 'Void']].map(([v, l]) => <PillLink key={v} size="sm" variant={v === status ? 'primary' : 'flat'} href={href('invoices', { status: v })}>{l}</PillLink>)}</Track>}>
          {!invoices?.ok ? <Notice tone="alert">{invoices?.error}</Notice> : invoices.data.invoices.length ? (
            <DataTable label="Invoices" head={[{ label: 'Status' }, { label: 'Invoice' }, { label: 'Customer' }, { label: 'For' }, { label: 'Due' }, { label: 'Total', className: 'text-right' }, { label: 'Balance', className: 'text-right' }, { label: '' }]}>
              {invoices.data.invoices.map((i) => {
                const balance = Math.max(0, i.totalCents - i.paidCents);
                const overdue = balance > 0 && i.dueOn && new Date(i.dueOn) < new Date();
                return (
                  <tr key={i.id}>
                    <Td><StatusCell tone={overdue ? 'alert' : tone[i.status] || 'off'}>{overdue ? 'Overdue' : humanize(i.status)}</StatusCell></Td>
                    <Td className="whitespace-nowrap">No. {i.number ?? '—'}<div className="text-xs text-muted-foreground">{KIND[i.kind] || humanize(i.kind)}</div></Td>
                    <Td>{i.account ? <Link className="underline-offset-4 hover:underline" href={`/dashboard/platform/accounts/${i.account.id}`}>{i.account.name}</Link> : i.seller ? `${i.seller.firstName} ${i.seller.lastName}` : '—'}</Td>
                    <Td className="max-w-64 whitespace-normal text-xs text-muted-foreground">{i.lines.slice(0, 3).map((l) => l.description).join(', ')}{i.lines.length > 3 ? ` and ${i.lines.length - 3} more` : ''}</Td>
                    <Td className="whitespace-nowrap">{day(i.dueOn)}</Td>
                    <Td className="text-right tabular-nums">{money(i.totalCents)}</Td>
                    <Td className="text-right font-semibold tabular-nums">{i.status === 'void' ? '—' : money(balance)}{i.refundedCents ? <div className="text-xs font-normal text-muted-foreground">{money(i.refundedCents)} refunded</div> : null}</Td>
                    <Td className="text-right">
                      {balance > 0 && i.status !== 'void' ? (
                        <Track>
                          <CommandDialog label="Record payment" variant="primary" title={`Payment on invoice No. ${i.number}`} moneyScope={`invoice-pay:${i.id}`} fixed={{ invoiceId: i.id }} action={recordPaymentAction} submitLabel="Record payment" description="For a check, ACH or wire that has arrived. Cash is taken at the cashier window; card is paid by the customer online."
                            fields={[{ name: 'method', label: 'Paid by', type: 'select', required: true, defaultValue: 'check', options: METHODS }, { name: 'amount', label: 'Amount received ($)', type: 'money', required: true, defaultValue: dollars(balance) }, { name: 'reference', label: 'Check number or reference', required: true }]} />
                          {i.paidCents === 0 ? <CommandDialog label="Void" variant="flat" title={`Void invoice No. ${i.number}`} fixed={{ invoiceId: i.id }} action={voidInvoiceAction} submitLabel="Void invoice" fields={[{ name: 'reason', label: 'Reason', required: true }]} /> : null}
                        </Track>
                      ) : i.status === 'void' ? <span className="text-xs text-muted-foreground">{i.voidReason}</span> : null}
                    </Td>
                  </tr>
                );
              })}
            </DataTable>
          ) : <Empty>{status === 'open' ? 'Every invoice is paid.' : `No ${status} invoices.`}</Empty>}
          {pager}
        </Section>
      ) : null}

      {tab === 'payments' ? (!payments?.ok ? <Notice tone="alert">{payments?.error}</Notice> : (
        <>
          <Section title="Payments received" count={payments.data.paymentsCount}>
            {payments.data.payments.length ? (
              <DataTable label="Payments" head={[{ label: 'Received' }, { label: 'Invoice' }, { label: 'Customer' }, { label: 'Method' }, { label: 'Reference' }, { label: 'Amount', className: 'text-right' }, { label: '' }]}>
                {payments.data.payments.map((p) => {
                  const room = p.amountCents - p.refundedCents;
                  return (
                    <tr key={p.id}>
                      <Td className="whitespace-nowrap">{dateTimeIn(p.receivedAt, ctx.yards[0]?.timezone)}</Td>
                      <Td>No. {p.invoice?.number ?? '—'}</Td>
                      <Td>{p.invoice?.account?.name || (p.invoice?.seller ? `${p.invoice.seller.firstName} ${p.invoice.seller.lastName}` : '—')}</Td>
                      <Td className="capitalize">{p.method === 'ach' ? 'ACH' : p.method}</Td>
                      <Td className="max-w-40 truncate font-mono text-xs">{p.method === 'card' ? '' : p.reference}</Td>
                      <Td className="text-right font-semibold tabular-nums">{money(p.amountCents)}{p.refundedCents ? <div className="text-xs font-normal text-muted-foreground">{money(p.refundedCents)} refunded</div> : null}</Td>
                      <Td className="text-right">{room > 0 && p.status === 'succeeded' ? (
                        <CommandDialog label="Refund" title={`Refund on invoice No. ${p.invoice?.number ?? ''}`} moneyScope={`refund:${p.id}`} fixed={{ paymentId: p.id }} action={refundPaymentAction} submitLabel="Refund" variant="raised"
                          description={p.method === 'card' ? 'The money goes back to the customer’s card.' : `This records the refund. Return the ${p.method === 'cash' ? 'cash' : 'money'} to the customer yourself.`}
                          fields={[{ name: 'amount', label: `Amount ($), up to ${dollars(room)}`, type: 'money', required: true, defaultValue: dollars(room) }, { name: 'reason', label: 'Reason', required: true }]} />
                      ) : null}</Td>
                    </tr>
                  );
                })}
              </DataTable>
            ) : <Empty>No payments have been received yet.</Empty>}
            {pager}
          </Section>
          <Section title="Refunds" count={payments.data.refunds.length}>
            {payments.data.refunds.length ? (
              <DataTable label="Refunds" head={[{ label: 'Status' }, { label: 'When' }, { label: 'Invoice' }, { label: 'Method' }, { label: 'Reason' }, { label: 'By' }, { label: 'Amount', className: 'text-right' }]}>
                {payments.data.refunds.map((r) => (
                  <tr key={r.id}>
                    <Td><StatusCell tone={tone[r.status] || 'off'}>{humanize(r.status)}</StatusCell></Td>
                    <Td className="whitespace-nowrap">{dateTimeIn(r.createdAt, ctx.yards[0]?.timezone)}</Td>
                    <Td>No. {r.payment?.invoice?.number ?? '—'}</Td>
                    <Td className="capitalize">{r.payment?.method}</Td>
                    <Td className="max-w-64 whitespace-normal">{r.reason}{r.failureMessage ? <div className="text-xs text-destructive">{r.failureMessage}</div> : null}</Td>
                    <Td>{r.createdBy?.name || '—'}</Td>
                    <Td className="text-right font-semibold tabular-nums">{money(r.amountCents)}</Td>
                  </tr>
                ))}
              </DataTable>
            ) : <Empty>No refunds have been made.</Empty>}
          </Section>
        </>
      )) : null}
    </>,
  );
}
