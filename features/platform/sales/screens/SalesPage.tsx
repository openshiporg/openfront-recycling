import Link from 'next/link';
import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { DataTable, Empty, Notice, PageHeader, PillLink, Readouts, Restricted, Section, StatusCell, StatusTabs, Td, Track, liveStamp, type Tone } from '@/features/platform/lib/ui';
import { getStaffContext, pickYard } from '@/features/platform/lib/staff';
import { YardSwitcher } from '@/features/platform/lib/YardSwitcher';
import { CommandDialog, type CommandField } from '@/features/platform/lib/CommandDialog';
import { dateTimeIn, titleCase as humanize, money } from '@/features/platform/lib/format';
import { cancelOrderAction, cancelShipmentAction, confirmOrderAction, createOrderAction, decideClaimAction, decideOfferAction, draftListingAction, fulfilOrderAction, getSales, recordDeliveryAction, scheduleShipmentAction, setListingStatusAction } from '../actions';

const late = (v: string | null | undefined) => Boolean(v && new Date(v) <= new Date());
type Props = { searchParams?: Promise<Record<string, string | string[] | undefined>> };
const BASE = '/dashboard/platform/sales';
const TABS = ['orders', 'listings', 'offers', 'claims'] as const;
const tone: Record<string, Tone> = { draft: 'wait', open: 'live', paused: 'wait', sold_out: 'off', closed: 'off', submitted: 'wait', countered: 'info', accepted: 'live', declined: 'off', withdrawn: 'off', expired: 'off', confirmed: 'info', in_fulfilment: 'live', fulfilled: 'live', cancelled: 'off', scheduled: 'wait', loading: 'live', loaded: 'live', released: 'info', delivered: 'live', reconciled: 'live', rejected: 'off' };
const UNITS = ['lb', 'cwt', 'net_ton', 'gross_ton', 'kg', 'metric_tonne', 'each'].map((u) => ({ value: u, label: humanize(u) }));
const FORMS = ['loose', 'bale', 'box', 'gaylord', 'drum', 'pallet', 'bundle'].map((u) => ({ value: u, label: humanize(u) }));
const price = (v: string | null, unit: string) => (v === null ? '—' : `$${Number(v).toFixed(Number(v) < 10 ? 4 : 2).replace(/(\.\d\d)0+$/, '$1')} / ${unit.replace(/_/g, ' ')}`);
const w = (v: string | null) => (v === null ? '—' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 }));

export async function SalesPage({ searchParams }: Props) {
  const params = (await searchParams) || {};
  const breadcrumbs = [{ type: 'link' as const, label: 'Dashboard', href: '/dashboard' }, { type: 'page' as const, label: 'Sales' }];
  const shell = (body: React.ReactNode) => <PageContainer title="Sales" breadcrumbs={breadcrumbs}><div className="flex flex-col gap-6 p-4 md:p-6">{body}</div></PageContainer>;
  const ctx = await getStaffContext();
  if (!ctx.ok) return shell(<Notice tone="alert">{ctx.error}</Notice>);
  if (!ctx.role.canManageSales) return shell(<Restricted>Your role doesn’t include sales.</Restricted>);
  const yard = pickYard(ctx.yards, params.yard);
  if (!yard) return shell(<Restricted>You are not assigned to a yard yet. A manager can add you to a yard under Team.</Restricted>);
  // Loading days are plain calendar days; closing and expiry times are moments, shown in the yard's time.
  const day = (v: string | null) => (v ? new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '');
  const dayHere = (v: string | null) => (v ? new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: yard.timezone || 'America/New_York' }) : '');

  const tab = (TABS as readonly string[]).includes(String(params.tab)) ? String(params.tab) : 'orders';
  const closed = params.show === 'closed';
  const href = (t: string, extra: Record<string, string> = {}) => `${BASE}?${new URLSearchParams({ yard: yard.id, tab: t, ...extra }).toString()}`;
  const r = await getSales(yard.id, closed);
  if (!r.ok) return shell(<Notice tone="alert">{r.error}</Notice>);
  const { listings, offers, salesOrders: orders, claims, accounts, materials } = r.data;
  const tz = yard.timezone;
  const materialOptions = materials.map((m) => ({ value: m.id, label: m.name }));
  const toggle = <PillLink size="sm" variant="flat" href={href(tab, closed ? {} : { show: 'closed' })}>{closed ? 'Show current' : 'Show finished'}</PillLink>;

  const listingFields: CommandField[] = [
    { name: 'materialId', label: 'Material', type: 'select', required: true, options: materialOptions },
    { name: 'title', label: 'Title buyers see', required: true, placeholder: 'Baled #1 copper, clean' },
    { name: 'form', label: 'Form', type: 'select', required: true, defaultValue: 'loose', options: FORMS },
    { name: 'estimatedWeight', label: 'Weight for sale', type: 'number', required: true },
    { name: 'unit', label: 'Priced per', type: 'select', required: true, defaultValue: 'lb', options: UNITS },
    { name: 'askUnitPrice', label: 'Asking price ($ per unit)', type: 'number', help: 'Needed for buy-now. Leave empty to take offers only.' },
    { name: 'minimumWeight', label: 'Smallest weight a buyer may take', type: 'number' },
    { name: 'terms', label: 'Terms', type: 'select', required: true, defaultValue: 'fob_yard', options: [{ value: 'fob_yard', label: 'FOB yard (buyer collects)' }, { value: 'delivered', label: 'Delivered' }] },
    { name: 'closesAt', label: 'Closes on', type: 'date' },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'allowOffers', label: 'Buyers may make offers', type: 'checkbox', defaultValue: 'true' },
    { name: 'buyNow', label: 'Buyers may buy at the asking price', type: 'checkbox' },
    { name: 'publish', label: 'Publish now (otherwise it stays a draft)', type: 'checkbox', defaultValue: 'true' },
  ];
  const orderFields: CommandField[] = [
    { name: 'accountId', label: 'Buyer', type: 'select', required: true, options: accounts.map((a) => ({ value: a.id, label: a.name })) },
    { name: 'lines', label: 'Materials', type: 'rows', required: true, addLabel: 'Add a material', columns: [
      { name: 'materialId', label: 'Material', type: 'select', required: true, options: materialOptions },
      { name: 'weight', label: 'Weight', type: 'number', required: true },
      { name: 'unitPrice', label: 'Price ($)', type: 'number', required: true },
      { name: 'unit', label: 'Per', type: 'select', required: true, defaultValue: 'lb', options: UNITS },
    ] },
    { name: 'buyerReference', label: 'Buyer’s PO number' },
    { name: 'shipTo', label: 'Ship to', type: 'textarea' },
    { name: 'shipWindowStart', label: 'Ship from', type: 'date' },
    { name: 'shipWindowEnd', label: 'Ship by', type: 'date' },
    { name: 'confirm', label: 'Confirm the order now (reserves the material)', type: 'checkbox', defaultValue: 'true' },
  ];

  return shell(
    <>
      <PageHeader title="Sales" tone="live" meta={<>{yard.name} · updated {liveStamp(new Date(), tz)}</>} actions={<YardSwitcher yards={ctx.yards} yardId={yard.id} />} />
      <Readouts items={[
        { label: closed ? 'Finished orders' : 'Orders in hand', value: orders.length, tone: 'live' },
        { label: 'Shipments to load', value: closed ? '—' : orders.reduce((n, o) => n + o.shipments.filter((s) => ['scheduled', 'loading'].includes(s.status)).length, 0), tone: 'wait' },
        { label: 'Offers to answer', value: closed ? '—' : offers.filter((o) => o.status === 'submitted' && !late(o.expiresAt)).length, tone: 'wait' },
        { label: 'Listings open', value: closed ? '—' : listings.filter((l) => l.status === 'open' && !late(l.closesAt)).length },
        { label: 'Claims open', value: closed ? '—' : claims.length, tone: claims.length && !closed ? 'alert' : undefined },
      ]} />
      <StatusTabs label="Sales" current={tab} hrefFor={(t) => href(t, closed ? { show: 'closed' } : {})} tabs={[{ value: 'orders', label: 'Orders and shipments', count: orders.length }, { value: 'listings', label: 'Listings', count: listings.length }, { value: 'offers', label: 'Offers', count: offers.length }, { value: 'claims', label: 'Claims', count: claims.length }]} />

      {tab === 'orders' ? (
        <Section title={closed ? 'Finished and cancelled orders' : 'Orders in hand'} actions={<Track wrap>{toggle}<CommandDialog label="New sales order" variant="primary" title="New sales order" fixed={{ yardId: yard.id }} action={createOrderAction} submitLabel="Create order" description="For a sale agreed by phone or email. Offers accepted on a listing make their own order." fields={orderFields} /></Track>}>
          {orders.length ? (
            <ul className="flex flex-col gap-4">
              {orders.map((o) => (
                <li key={o.id} className="rounded-[6px] border">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b p-3">
                    <div>
                      <p className="flex flex-wrap items-center gap-x-3 text-sm font-semibold"><span>Order {o.number}</span><StatusCell tone={tone[o.status] || 'off'}>{humanize(o.status)}</StatusCell></p>
                      <p className="text-sm">{o.account ? <Link className="underline-offset-4 hover:underline" href={`/dashboard/platform/accounts/${o.account.id}`}>{o.account.name}</Link> : '—'}{o.buyerReference ? ` · PO ${o.buyerReference}` : ''}</p>
                      <p className="text-xs text-muted-foreground">{o.paymentTerms === 'prepay' ? 'Prepay' : `Net ${o.netDays ?? 0} days`} · paid on {o.weightBasis} weight{o.shipWindowStart || o.shipWindowEnd ? ` · ship ${day(o.shipWindowStart)}–${day(o.shipWindowEnd)}` : ''}{o.shipTo ? ` · to ${o.shipTo}` : ''}</p>
                      {o.cancelReason ? <p className="text-xs text-muted-foreground">Cancelled: {o.cancelReason}</p> : null}
                    </div>
                    <Track wrap>
                      {o.status === 'draft' ? <CommandDialog label="Confirm order" variant="primary" fixed={{ orderId: o.id }} action={confirmOrderAction} /> : null}
                      {['confirmed', 'in_fulfilment'].includes(o.status) ? (
                        <CommandDialog label="Schedule shipment" variant="primary" title={`Schedule a shipment on order ${o.number}`} fixed={{ orderId: o.id }} action={scheduleShipmentAction} submitLabel="Schedule shipment" description="The scale house then opens an outbound ticket for this shipment and weighs the truck out."
                          fields={[{ name: 'scheduledFor', label: 'Loading day', type: 'date' }, { name: 'carrier', label: 'Carrier' }, { name: 'driverName', label: 'Driver' }, { name: 'truckPlate', label: 'Truck plate' }, { name: 'trailerNumber', label: 'Trailer number' }, { name: 'sealNumber', label: 'Seal number' }, { name: 'freight', label: 'Freight charged to the buyer ($)', type: 'money' }]} />
                      ) : null}
                      {o.status === 'in_fulfilment' ? <CommandDialog label="Mark fulfilled" title={`Order ${o.number} fulfilled`} fixed={{ orderId: o.id }} action={fulfilOrderAction} submitLabel="Mark fulfilled" description="Nothing more will ship on this order. Material still reserved for it goes back on sale." /> : null}
                      {['draft', 'confirmed', 'in_fulfilment'].includes(o.status) ? <CommandDialog label="Cancel" variant="flat" title={`Cancel order ${o.number}`} fixed={{ orderId: o.id }} action={cancelOrderAction} submitLabel="Cancel order" fields={[{ name: 'reason', label: 'Reason', required: true }]} /> : null}
                    </Track>
                  </div>
                  <DataTable label={`Order ${o.number} lines`} head={[{ label: 'Material' }, { label: 'Ordered', className: 'text-right' }, { label: 'Shipped', className: 'text-right' }, { label: 'Price', className: 'text-right' }]}>
                    {o.lines.map((l) => <tr key={l.id}><Td>{l.materialName}</Td><Td className="text-right tabular-nums">{w(l.weight)}</Td><Td className="text-right tabular-nums">{w(l.shippedWeight)}</Td><Td className="text-right tabular-nums">{price(l.unitPrice, l.unit)}</Td></tr>)}
                  </DataTable>
                  {o.shipments.length ? (
                    <div className="border-t">
                      <DataTable label={`Order ${o.number} shipments`} head={[{ label: 'Status' }, { label: 'Shipment' }, { label: 'Truck' }, { label: 'Shipped', className: 'text-right' }, { label: 'Received', className: 'text-right' }, { label: 'Invoice' }, { label: '' }]}>
                        {o.shipments.map((s) => (
                          <tr key={s.id}>
                            <Td><StatusCell tone={tone[s.status] || 'off'}>{humanize(s.status)}</StatusCell></Td>
                            <Td className="whitespace-nowrap">No. {s.number}<div className="text-xs text-muted-foreground">{s.bolNumber}{s.scheduledFor ? ` · ${day(s.scheduledFor)}` : ''}</div></Td>
                            <Td className="text-xs">{[s.carrier, s.driverName, s.truckPlate].filter(Boolean).join(' · ') || '—'}{s.ticket ? <div><Link className="underline underline-offset-4" href={`/dashboard/platform/scale-house/${s.ticket.id}`}>Ticket {s.ticket.number}</Link></div> : null}</Td>
                            <Td className="text-right tabular-nums">{Number(s.shippedWeight) ? w(s.shippedWeight) : '—'}</Td>
                            <Td className="text-right tabular-nums">{w(s.receivedWeight)}</Td>
                            <Td>{s.invoice ? `No. ${s.invoice.number} · ${humanize(s.invoice.status)}` : '—'}{s.freightCents ? <div className="text-xs text-muted-foreground">Freight {money(s.freightCents)}</div> : null}</Td>
                            <Td className="text-right">
                              <Track wrap>
                                {['released', 'loaded'].includes(s.status) ? <CommandDialog label="Record delivery" variant="primary" title={`Shipment ${s.number} delivered`} fixed={{ shipmentId: s.id }} action={recordDeliveryAction} submitLabel="Record delivery" description={o.weightBasis === 'received' ? 'This buyer pays on received weight: a difference from the shipped weight adjusts the invoice.' : 'This buyer pays on shipped weight; the received weight is kept for the record.'} fields={[{ name: 'receivedWeight', label: 'Weight the buyer received', type: 'number', defaultValue: s.shippedWeight || '' }, { name: 'gradeNote', label: 'Buyer’s grade note', type: 'textarea' }]} /> : null}
                                {['scheduled', 'loading'].includes(s.status) ? <CommandDialog label="Cancel" variant="flat" title={`Cancel shipment ${s.number}`} fixed={{ shipmentId: s.id }} action={cancelShipmentAction} submitLabel="Cancel shipment" fields={[{ name: 'reason', label: 'Reason', required: true }]} /> : null}
                              </Track>
                            </Td>
                          </tr>
                        ))}
                      </DataTable>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : <Empty>{closed ? 'No finished orders yet.' : 'No orders in hand. Create one, or accept an offer on a listing.'}</Empty>}
        </Section>
      ) : null}

      {tab === 'listings' ? (
        <Section title={closed ? 'Sold out and closed listings' : 'Listings'} actions={<Track wrap>{toggle}<CommandDialog label="New listing" variant="primary" title="New listing" fixed={{ yardId: yard.id }} action={draftListingAction} submitLabel="Save listing" fields={listingFields} /></Track>}>
          {listings.length ? (
            <DataTable label="Listings" head={[{ label: 'Status' }, { label: 'Listing' }, { label: 'Available', className: 'text-right' }, { label: 'Asking', className: 'text-right' }, { label: 'Sells by' }, { label: 'Offers', className: 'text-right' }, { label: '' }]}>
              {listings.map((l) => (
                <tr key={l.id}>
                  <Td><StatusCell tone={l.status === 'open' && late(l.closesAt) ? 'off' : tone[l.status] || 'off'}>{l.status === 'open' && late(l.closesAt) ? 'Past its closing date' : humanize(l.status)}</StatusCell></Td>
                  <Td className="max-w-72 whitespace-normal">{l.status === 'open' ? <Link className="underline-offset-4 hover:underline" href={`/market/${l.id}`}>{l.title}</Link> : l.title}<div className="text-xs text-muted-foreground">{l.material?.name} · {humanize(l.form)} · {l.terms === 'delivered' ? 'delivered' : 'FOB yard'}{l.closesAt ? ` · closes ${dayHere(l.closesAt)}` : ''}</div></Td>
                  <Td className="text-right tabular-nums">{w(l.availableWeight ?? l.estimatedWeight)}{l.minimumWeight ? <div className="text-xs text-muted-foreground">min {w(l.minimumWeight)}</div> : null}</Td>
                  <Td className="text-right tabular-nums">{price(l.askUnitPrice, l.unit)}</Td>
                  <Td className="text-xs">{[l.buyNow ? 'Buy now' : '', l.allowOffers ? 'Offers' : ''].filter(Boolean).join(' · ')}</Td>
                  <Td className="text-right tabular-nums">{l.offersCount}</Td>
                  <Td className="text-right">
                    <Track wrap>
                      {l.status === 'draft' || l.status === 'paused' ? <CommandDialog label={l.status === 'draft' ? 'Publish' : 'Reopen'} variant="primary" fixed={{ listingId: l.id, status: 'open' }} action={setListingStatusAction} /> : null}
                      {l.status === 'open' ? <CommandDialog label="Pause" fixed={{ listingId: l.id, status: 'paused' }} action={setListingStatusAction} /> : null}
                      {['draft', 'open', 'paused'].includes(l.status) ? <CommandDialog label="Close" variant="flat" title={`Close “${l.title}”`} fixed={{ listingId: l.id, status: 'closed' }} action={setListingStatusAction} submitLabel="Close listing" description="Buyers no longer see it and open offers on it can no longer be accepted." /> : null}
                    </Track>
                  </Td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty>{closed ? 'No closed listings.' : 'Nothing is listed for sale. Add a listing so buyers can see it and make offers.'}</Empty>}
        </Section>
      ) : null}

      {tab === 'offers' ? (
        <Section title={closed ? 'Answered offers' : 'Offers waiting'} actions={toggle}>
          {offers.length ? (
            <DataTable label="Offers" head={[{ label: 'Status' }, { label: 'Buyer' }, { label: 'Listing' }, { label: 'Weight', className: 'text-right' }, { label: 'Offered', className: 'text-right' }, { label: 'Asking', className: 'text-right' }, { label: '' }]}>
              {offers.map((o) => (
                <tr key={o.id}>
                  <Td><StatusCell tone={late(o.expiresAt) ? 'off' : tone[o.status] || 'off'}>{late(o.expiresAt) && !closed ? 'Expired' : o.status === 'submitted' ? 'To answer' : o.status === 'countered' ? 'Countered, waiting for buyer' : humanize(o.status)}</StatusCell></Td>
                  <Td className="max-w-64 whitespace-normal">{o.account ? <Link className="underline-offset-4 hover:underline" href={`/dashboard/platform/accounts/${o.account.id}`}>{o.account.name}</Link> : '—'}<div className="text-xs text-muted-foreground">{o.contact?.name} · {dateTimeIn(o.createdAt, tz)}</div>{o.message ? <div className="text-xs">“{o.message}”</div> : null}</Td>
                  <Td className="max-w-56 whitespace-normal">{o.listing?.title}<div className="text-xs text-muted-foreground">{w(o.listing?.availableWeight ?? null)} left</div></Td>
                  <Td className="text-right tabular-nums">{w(o.weight)}{o.counterWeight ? <div className="text-xs text-muted-foreground">counter {w(o.counterWeight)}</div> : null}</Td>
                  <Td className="text-right tabular-nums">{price(o.unitPrice, o.unit)}{o.counterUnitPrice ? <div className="text-xs text-muted-foreground">counter {price(o.counterUnitPrice, o.unit)}</div> : null}</Td>
                  <Td className="text-right tabular-nums">{price(o.listing?.askUnitPrice ?? null, o.unit)}</Td>
                  <Td className="text-right">
                    {late(o.expiresAt) && !closed ? <span className="text-xs text-muted-foreground">Ran out {dayHere(o.expiresAt!)}. The buyer can send a new offer.</span> : o.status === 'submitted' ? (
                      <Track wrap>
                        <CommandDialog label="Accept" variant="primary" title={`Accept the offer from ${o.account?.name}`} fixed={{ offerId: o.id, decision: 'accept' }} action={decideOfferAction} submitLabel="Accept offer" description={`${w(o.weight)} at ${price(o.unitPrice, o.unit)}. Accepting makes a confirmed sales order and takes the weight off the listing.`} />
                        <CommandDialog label="Counter" title={`Counter the offer from ${o.account?.name}`} fixed={{ offerId: o.id, decision: 'counter' }} action={decideOfferAction} submitLabel="Send counter" fields={[{ name: 'counterUnitPrice', label: `Your price ($ per ${humanize(o.unit)})`, type: 'number' }, { name: 'counterWeight', label: 'Your weight', type: 'number' }, { name: 'counterMessage', label: 'Message to the buyer', type: 'textarea' }]} />
                        <CommandDialog label="Decline" variant="flat" title={`Decline the offer from ${o.account?.name}`} fixed={{ offerId: o.id, decision: 'decline' }} action={decideOfferAction} submitLabel="Decline offer" fields={[{ name: 'reason', label: 'Reason the buyer sees', required: true }]} />
                      </Track>
                    ) : <span className="text-xs text-muted-foreground">{o.salesOrder ? `Order ${o.salesOrder.number}` : o.decisionReason}</span>}
                  </Td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty>{closed ? 'No answered offers.' : 'No offers are waiting.'}</Empty>}
        </Section>
      ) : null}

      {tab === 'claims' ? (
        <Section title={closed ? 'Decided claims' : 'Claims to decide'} actions={toggle}>
          {claims.length ? (
            <DataTable label="Claims" head={[{ label: 'Status' }, { label: 'Buyer' }, { label: 'Shipment' }, { label: 'Claim' }, { label: 'Claimed', className: 'text-right' }, { label: '' }]}>
              {claims.map((c) => (
                <tr key={c.id}>
                  <Td><StatusCell tone={tone[c.status] || (c.status === 'open' ? 'alert' : 'off')}>{humanize(c.status)}</StatusCell></Td>
                  <Td>{c.account?.name || '—'}<div className="text-xs text-muted-foreground">{dateTimeIn(c.createdAt, tz)}</div></Td>
                  <Td className="whitespace-nowrap">No. {c.shipment?.number}<div className="text-xs text-muted-foreground">Order {c.shipment?.order?.number}</div></Td>
                  <Td className="max-w-80 whitespace-normal"><span className="capitalize">{humanize(c.kind)}</span><div className="text-xs">{c.description}</div>{c.decisionReason ? <div className="text-xs text-muted-foreground">Decision: {c.decisionReason}</div> : null}</Td>
                  <Td className="text-right tabular-nums">{money(c.claimedCents)}{c.creditCents ? <div className="text-xs text-muted-foreground">credited {money(c.creditCents)}</div> : null}</Td>
                  <Td className="text-right">
                    {c.status === 'open' ? (
                      <Track wrap>
                        <CommandDialog label="Give credit" variant="primary" title={`Credit ${c.account?.name}`} moneyScope={`claim:${c.id}`} fixed={{ claimId: c.id, decision: 'accept' }} action={decideClaimAction} submitLabel="Give credit" description="The credit comes off the unpaid invoice first; anything already paid is refunded." fields={[{ name: 'credit', label: 'Credit ($)', type: 'money', required: true, defaultValue: (c.claimedCents / 100).toFixed(2) }, { name: 'reason', label: 'Note to the buyer' }]} />
                        <CommandDialog label="Reject" variant="flat" title={`Reject the claim from ${c.account?.name}`} fixed={{ claimId: c.id, decision: 'reject' }} action={decideClaimAction} submitLabel="Reject claim" fields={[{ name: 'reason', label: 'Reason the buyer sees', required: true }]} />
                      </Track>
                    ) : null}
                  </Td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty>{closed ? 'No decided claims.' : 'No claims are open.'}</Empty>}
        </Section>
      ) : null}
    </>,
  );
}
