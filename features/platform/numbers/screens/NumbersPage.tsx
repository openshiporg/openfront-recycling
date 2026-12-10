import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DataTable, Empty, Notice, PageHeader, PillLink, Readouts, Restricted, Section, Td, Track, pillClass } from '@/features/platform/lib/ui';
import { getStaffContext, pickYard } from '@/features/platform/lib/staff';
import { YardSwitcher } from '@/features/platform/lib/YardSwitcher';
import { titleCase as humanize, money } from '@/features/platform/lib/format';
import { getNumbers, type NumberRow } from '../actions';

type Props = { searchParams?: Promise<Record<string, string | string[] | undefined>> };
const BASE = '/dashboard/platform/numbers';
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const shift = (d: string, days: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + days); return x.toISOString().slice(0, 10); };
const show = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const w = (v: string | null) => Number(v || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });

function MaterialTable({ label, rows, total }: { label: string; rows: NumberRow[]; total: string }) {
  if (!rows.length) return <Empty>Nothing in these days.</Empty>;
  return (
    <DataTable label={label} head={[{ label: 'Material' }, { label: 'Lines', className: 'text-right' }, { label: 'Weight', className: 'text-right' }, { label: total, className: 'text-right' }, { label: 'Average price', className: 'text-right' }]}>
      {rows.map((r) => (
        <tr key={r.label}><Td>{r.label}</Td><Td className="text-right tabular-nums">{r.count}</Td><Td className="text-right tabular-nums">{w(r.weight)}</Td><Td className="text-right tabular-nums">{money(r.cents)}</Td><Td className="text-right tabular-nums">{Number(r.weight) ? `$${(r.cents / 100 / Number(r.weight)).toFixed(4)}` : '—'}</Td></tr>
      ))}
    </DataTable>
  );
}
function MethodTable({ label, rows }: { label: string; rows: NumberRow[] }) {
  if (!rows.length) return <Empty>Nothing in these days.</Empty>;
  return (
    <DataTable label={label} head={[{ label: 'How' }, { label: 'Payments', className: 'text-right' }, { label: 'Amount', className: 'text-right' }]}>
      {rows.map((r) => <tr key={r.label}><Td>{r.label === 'ach' ? 'ACH' : humanize(r.label)}</Td><Td className="text-right tabular-nums">{r.count}</Td><Td className="text-right tabular-nums">{money(r.cents)}</Td></tr>)}
      <tr><Td className="font-semibold">Total</Td><Td className="text-right font-semibold tabular-nums">{rows.reduce((s, r) => s + r.count, 0)}</Td><Td className="text-right font-semibold tabular-nums">{money(rows.reduce((s, r) => s + r.cents, 0))}</Td></tr>
    </DataTable>
  );
}

export async function NumbersPage({ searchParams }: Props) {
  const params = (await searchParams) || {};
  const breadcrumbs = [{ type: 'link' as const, label: 'Dashboard', href: '/dashboard' }, { type: 'page' as const, label: 'Numbers' }];
  const shell = (body: React.ReactNode) => <PageContainer title="Numbers" breadcrumbs={breadcrumbs}><div className="flex flex-col gap-6 p-4 md:p-6">{body}</div></PageContainer>;
  const ctx = await getStaffContext();
  if (!ctx.ok) return shell(<Notice tone="alert">{ctx.error}</Notice>);
  if (!ctx.role.canViewReports) return shell(<Restricted>Your role doesn’t include reports.</Restricted>);
  const yard = pickYard(ctx.yards, params.yard);
  if (!yard) return shell(<Restricted>You are not assigned to a yard yet. A manager can add you to a yard under Team.</Restricted>);

  const today = new Date().toLocaleDateString('en-CA', { timeZone: yard.timezone || 'America/New_York' });
  const to = isDay(params.to) ? params.to : today;
  const from = isDay(params.from) && params.from <= to ? params.from : to;
  const href = (a: string, b: string) => `${BASE}?${new URLSearchParams({ yard: yard.id, from: a, to: b }).toString()}`;
  const r = await getNumbers(yard.id, from, to);
  const d = r.ok ? r.data.yardNumbers : null;
  const paid = d ? d.paidOut.reduce((s, x) => s + x.cents, 0) : 0;
  const got = d ? d.collected.reduce((s, x) => s + x.cents, 0) : 0;

  return shell(
    <>
      <PageHeader title="Numbers" tone="live" meta={<>{yard.name} · {from === to ? show(from) : `${show(from)} to ${show(to)}`}</>} actions={<YardSwitcher yards={ctx.yards} yardId={yard.id} />} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Track wrap label="Quick ranges">
          <PillLink size="sm" variant={from === today && to === today ? 'primary' : 'flat'} href={href(today, today)}>Today</PillLink>
          <PillLink size="sm" variant="flat" href={href(shift(today, -1), shift(today, -1))}>Yesterday</PillLink>
          <PillLink size="sm" variant="flat" href={href(shift(today, -6), today)}>Last 7 days</PillLink>
          <PillLink size="sm" variant="flat" href={href(`${today.slice(0, 8)}01`, today)}>This month</PillLink>
          <PillLink size="sm" variant="flat" href={href(shift(`${today.slice(0, 8)}01`, -1).slice(0, 8) + '01', shift(`${today.slice(0, 8)}01`, -1))}>Last month</PillLink>
          <PillLink size="sm" variant="flat" href={href(`${today.slice(0, 4)}-01-01`, today)}>This year</PillLink>
        </Track>
        <form method="get" action={BASE} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="yard" value={yard.id} />
          <div className="grid gap-1"><Label htmlFor="n-from" className="text-xs">From</Label><Input id="n-from" name="from" type="date" defaultValue={from} className="w-40" /></div>
          <div className="grid gap-1"><Label htmlFor="n-to" className="text-xs">To</Label><Input id="n-to" name="to" type="date" defaultValue={to} className="w-40" /></div>
          <button type="submit" className={pillClass('raised', 'md')}>Show</button>
        </form>
      </div>
      {!r.ok ? <Notice tone="alert">{r.error}</Notice> : !d ? <Notice tone="alert">The numbers could not be loaded.</Notice> : (
        <>
          <Readouts items={[
            { label: 'Bought', value: money(d.inboundCents), tone: 'live' },
            { label: 'Tickets bought', value: d.inboundTickets },
            { label: 'Shipped', value: money(d.outboundCents), tone: 'info' },
            { label: 'Loads shipped', value: d.outboundTickets },
            { label: 'Paid to sellers', value: money(paid) },
            { label: 'Money received', value: money(got) },
            { label: 'Tickets voided', value: d.voidedTickets, tone: d.voidedTickets ? 'wait' : undefined },
            { label: `Drawer over / short (${d.drawersClosed} closed)`, value: money(d.drawerVarianceCents), tone: d.drawerVarianceCents ? 'alert' : undefined },
          ]} />
          <Section title="Bought, by material" count={d.bought.length}><MaterialTable label="Bought by material" rows={d.bought} total="Paid" /></Section>
          <Section title="Shipped, by material" count={d.shipped.length}><MaterialTable label="Shipped by material" rows={d.shipped} total="Sold for" /></Section>
          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Paid to sellers"><MethodTable label="Paid out by method" rows={d.paidOut} /></Section>
            <Section title="Money received"><MethodTable label="Money received by method" rows={d.collected} /></Section>
          </div>
        </>
      )}
    </>,
  );
}
