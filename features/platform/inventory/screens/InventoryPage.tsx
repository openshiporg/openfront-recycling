import Link from 'next/link';
import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { DataTable, Empty, Notice, PageHeader, Pager, PillLink, Readouts, Restricted, Section, StatusCell, StatusTabs, Td, Track, liveStamp, type Tone } from '@/features/platform/lib/ui';
import { getStaffContext, pickYard } from '@/features/platform/lib/staff';
import { YardSwitcher } from '@/features/platform/lib/YardSwitcher';
import { CommandDialog, type CommandField } from '@/features/platform/lib/CommandDialog';
import { dateTimeIn, titleCase as humanize, money } from '@/features/platform/lib/format';
import { adjustAction, getMovements, getStock, getUnits, getWork, moveUnitAction, processingRunAction, receiveTransferAction, regradeAction, reviewAction, sendTransferAction, tagUnitAction } from '../actions';

type Props = { searchParams?: Promise<Record<string, string | string[] | undefined>> };
const BASE = '/dashboard/platform/inventory';
const TABS = ['stock', 'tags', 'work', 'movements'] as const;
const FORMS = ['bale', 'box', 'gaylord', 'drum', 'pallet', 'bundle'].map((v) => ({ value: v, label: humanize(v) }));
const RUNS = ['bale', 'shear', 'shred', 'strip', 'sort', 'torch', 'other'].map((v) => ({ value: v, label: humanize(v) }));
const MOVE: Record<string, string> = { receive: 'Bought', ship: 'Shipped', regrade_out: 'Regraded out', regrade_in: 'Regraded in', process_in: 'Into processing', process_out: 'Out of processing', transfer_out: 'Sent to a yard', transfer_in: 'Received from a yard', adjust: 'Count correction', reverse: 'Reversed', hold: 'Put on hold', release: 'Released from hold' };
const tone: Record<string, Tone> = { available: 'live', held: 'wait', allocated: 'info', shipped: 'off', consumed: 'off', in_transit: 'wait', received: 'live', cancelled: 'off', posted: 'live', draft: 'wait', void: 'off' };
const n = (v: string | number | null | undefined) => (v === null || v === undefined || v === '' ? '—' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 }));
const signed = (v: string | null) => (v === null ? '—' : `${Number(v) > 0 ? '+' : ''}${n(v)}`);

export async function InventoryPage({ searchParams }: Props) {
  const params = (await searchParams) || {};
  const breadcrumbs = [{ type: 'link' as const, label: 'Dashboard', href: '/dashboard' }, { type: 'page' as const, label: 'Inventory' }];
  const shell = (body: React.ReactNode) => <PageContainer title="Inventory" breadcrumbs={breadcrumbs}><div className="flex flex-col gap-6 p-4 md:p-6">{body}</div></PageContainer>;
  const ctx = await getStaffContext();
  if (!ctx.ok) return shell(<Notice tone="alert">{ctx.error}</Notice>);
  const role = ctx.role;
  if (!role.canManageInventory && !role.canGradeTickets && !role.canManageSales && !role.canViewReports) return shell(<Restricted>Your role doesn’t include inventory.</Restricted>);
  const yard = pickYard(ctx.yards, params.yard);
  if (!yard) return shell(<Restricted>You are not assigned to a yard yet. A manager can add you to a yard under Team.</Restricted>);

  const manage = Boolean(role.canManageInventory);
  const regrade = manage || Boolean(role.canGradeTickets);
  const seesCost = manage || Boolean(role.canManageSales || role.canViewReports);
  const canReview = Boolean(role.canApproveVariances || role.canManageInventory);
  const tab = (TABS as readonly string[]).includes(String(params.tab)) ? String(params.tab) : 'stock';
  const page = Math.max(1, Number.parseInt(String(params.page || '1'), 10) || 1);
  const materialId = typeof params.material === 'string' ? params.material : '';
  const gone = params.show === 'gone';
  const href = (t: string, extra: Record<string, string> = {}) => `${BASE}?${new URLSearchParams({ yard: yard.id, tab: t, ...extra }).toString()}`;
  const [stock, movements, units, work] = await Promise.all([getStock(yard.id, canReview), tab === 'movements' ? getMovements(yard.id, page, materialId) : null, tab === 'tags' ? getUnits(yard.id, gone) : null, tab === 'work' ? getWork(yard.id) : null]);
  if (!stock.ok) return shell(<Notice tone="alert">{stock.error}</Notice>);
  const materials = stock.data.materials;
  const name = (id: string) => materials.find((m) => m.id === id)?.name || 'Material';
  const balances = stock.data.inventoryBalances.filter((b) => b.material).sort((a, b) => a.material!.name.localeCompare(b.material!.name));
  const review = stock.data.inventoryReviewQueue || [];
  const options = materials.map((m) => ({ value: m.id, label: m.name }));
  const inStock = balances.filter((b) => Number(b.onHandWeight) > 0).map((b) => ({ value: b.material!.id, label: `${b.material!.name} (${n(b.availableWeight)} free)` }));
  const others = ctx.yards.filter((y) => y.id !== yard.id);
  const lineCols: CommandField[] = [{ name: 'materialId', label: 'Material', type: 'select', required: true, options }, { name: 'weight', label: 'Weight', type: 'number', required: true }];

  return shell(
    <>
      <PageHeader title="Inventory" tone="live" meta={<>{yard.name} · updated {liveStamp(new Date(), yard.timezone)}</>} actions={<YardSwitcher yards={ctx.yards} yardId={yard.id} />} />
      <Readouts items={[
        { label: 'Materials in stock', value: balances.filter((b) => Number(b.onHandWeight) > 0).length, tone: 'live' },
        { label: 'On hand', value: n(balances.reduce((s, b) => s + Number(b.onHandWeight || 0), 0)) },
        { label: 'On hold', value: n(balances.reduce((s, b) => s + Number(b.heldWeight || 0), 0)), tone: 'wait' },
        { label: 'Reserved for orders', value: n(balances.reduce((s, b) => s + Number(b.reservedWeight || 0), 0)), tone: 'info' },
        ...(seesCost ? [{ label: 'Cost of stock', value: money(balances.reduce((s, b) => s + (b.totalCostCents || 0), 0)) }] : []),
      ]} />
      <StatusTabs label="Inventory" current={tab} hrefFor={(t) => href(t)} tabs={[{ value: 'stock', label: 'Stock', count: review.length || undefined, tone: review.length ? 'alert' : undefined }, { value: 'tags', label: 'Tagged units' }, { value: 'work', label: 'Processing and transfers' }, { value: 'movements', label: 'Movements' }]} />

      {tab === 'stock' ? (
        <>
          {review.length ? (
            <Section title="Movements to review" tone="alert" count={review.length}>
              <DataTable label="Movements to review" head={[{ label: 'When' }, { label: 'Material' }, { label: 'What' }, { label: 'Change', className: 'text-right' }, { label: 'Left after', className: 'text-right' }, { label: '' }]}>
                {review.map((m) => (
                  <tr key={m.movementId}>
                    <Td className="whitespace-nowrap">{dateTimeIn(m.occurredAt, yard.timezone)}</Td><Td>{m.materialName}</Td>
                    <Td className="max-w-72 whitespace-normal">{MOVE[m.kind] || humanize(m.kind)}{m.reason ? <div className="text-xs text-muted-foreground">{m.reason}</div> : null}</Td>
                    <Td className="text-right tabular-nums">{signed(m.weightDelta)}</Td><Td className="text-right tabular-nums">{n(m.weightAfter)}</Td>
                    <Td className="text-right">{role.canApproveVariances ? <CommandDialog label="Mark reviewed" fixed={{ movementId: m.movementId }} action={reviewAction} /> : <span className="text-xs text-muted-foreground">A manager reviews this</span>}</Td>
                  </tr>
                ))}
              </DataTable>
            </Section>
          ) : null}
          <Section title="Stock by material" count={balances.length} actions={regrade ? (
            <Track wrap>
              <CommandDialog label="Regrade" title="Regrade material" moneyScope={`regrade:${yard.id}`} fixed={{ yardId: yard.id }} action={regradeAction} submitLabel="Regrade" description="Moves weight from one material to another at its cost, for a load that was graded wrongly or sorted further."
                fields={[{ name: 'fromMaterialId', label: 'From', type: 'select', required: true, options: inStock }, { name: 'toMaterialId', label: 'To', type: 'select', required: true, options }, { name: 'weight', label: 'Weight', type: 'number', required: true }, { name: 'reason', label: 'Reason' }]} />
              {manage ? <CommandDialog label="Add stock not listed" title="Add stock that is not on the books" moneyScope={`adjust:${yard.id}:new`} fixed={{ yardId: yard.id, onHand: '0' }} action={adjustAction} submitLabel="Add stock" description="For material already in the yard that never went over the scale here, such as the stock on the day you start using this system."
                fields={[{ name: 'materialId', label: 'Material', type: 'select', required: true, options: options.filter((o) => !balances.some((b) => b.material!.id === o.value)) }, { name: 'counted', label: 'Weight in the yard', type: 'number', required: true }, { name: 'reason', label: 'Reason', required: true, defaultValue: 'Opening stock count' }]} /> : null}
            </Track>) : undefined}>
            {balances.length ? (
              <DataTable label="Stock by material" head={[{ label: 'Material' }, { label: 'On hand', className: 'text-right' }, { label: 'On hold', className: 'text-right' }, { label: 'Reserved', className: 'text-right' }, { label: 'Free to sell', className: 'text-right' }, ...(seesCost ? [{ label: 'Average cost', className: 'text-right' }, { label: 'Cost', className: 'text-right' }] : []), { label: '' }]}>
                {balances.map((b) => (
                  <tr key={b.id}>
                    <Td>{b.material!.name}<span className="ml-2 font-mono text-xs text-muted-foreground">{b.material!.code}</span></Td>
                    <Td className={`text-right tabular-nums ${Number(b.onHandWeight) < 0 ? 'text-destructive' : ''}`}>{n(b.onHandWeight)}</Td>
                    <Td className="text-right tabular-nums">{Number(b.heldWeight) ? n(b.heldWeight) : '—'}</Td>
                    <Td className="text-right tabular-nums">{Number(b.reservedWeight) ? n(b.reservedWeight) : '—'}</Td>
                    <Td className="text-right font-semibold tabular-nums">{n(b.availableWeight)}</Td>
                    {seesCost ? <><Td className="text-right tabular-nums">{b.averageCostPerUnit ? `$${(Number(b.averageCostPerUnit) / 100).toFixed(4)}` : '—'}</Td><Td className="text-right tabular-nums">{money(b.totalCostCents)}</Td></> : null}
                    <Td className="text-right"><Track>
                      {manage ? <CommandDialog label="Count" title={`Count ${b.material!.name}`} moneyScope={`adjust:${yard.id}:${b.material!.id}`} fixed={{ yardId: yard.id, materialId: b.material!.id, onHand: b.onHandWeight || '0' }} action={adjustAction} submitLabel="Post correction" description={`The books say ${n(b.onHandWeight)}. Enter what is really there; the difference is posted as a correction, and a large one goes to a manager to review.`}
                        fields={[{ name: 'counted', label: 'Weight you counted', type: 'number', required: true }, { name: 'reason', label: 'Reason', required: true, defaultValue: 'Stock count' }]} /> : null}
                      <PillLink size="sm" variant="flat" href={href('movements', { material: b.material!.id })}>History</PillLink>
                    </Track></Td>
                  </tr>
                ))}
              </DataTable>
            ) : <Empty>Nothing is in stock yet. Stock arrives when a ticket is completed at the scale.</Empty>}
          </Section>
        </>
      ) : null}

      {tab === 'tags' ? (
        <Section title={gone ? 'Shipped and used units' : 'Tagged units in the yard'} count={units?.ok ? units.data.inventoryUnits.length : undefined} actions={
          <Track wrap>
            <PillLink size="sm" variant="flat" href={href('tags', gone ? {} : { show: 'gone' })}>{gone ? 'Show units in the yard' : 'Show shipped and used'}</PillLink>
            {manage ? <CommandDialog label="Tag a unit" variant="primary" title="Tag a bale, box or pallet" fixed={{ yardId: yard.id }} action={tagUnitAction} submitLabel="Create tag" description="Gives one physical unit its own tag number, taken out of the untagged stock of that material."
              fields={[{ name: 'materialId', label: 'Material', type: 'select', required: true, options: inStock }, { name: 'weight', label: 'Weight', type: 'number', required: true }, { name: 'form', label: 'Form', type: 'select', required: true, defaultValue: 'bale', options: FORMS }, { name: 'location', label: 'Where it is kept', placeholder: 'Bay 3' }, { name: 'tagNumber', label: 'Tag number', help: 'Leave empty to get the next number.' }]} /> : null}
          </Track>}>
          {!units?.ok ? <Notice tone="alert">{units?.error}</Notice> : units.data.inventoryUnits.length ? (
            <DataTable label="Tagged units" head={[{ label: 'Status' }, { label: 'Tag' }, { label: 'Material' }, { label: 'Form' }, { label: 'Weight', className: 'text-right' }, ...(seesCost ? [{ label: 'Cost', className: 'text-right' }] : []), { label: 'Where' }, { label: '' }]}>
              {units.data.inventoryUnits.map((u) => (
                <tr key={u.id}>
                  <Td><StatusCell tone={tone[u.status] || 'off'}>{u.status === 'allocated' ? (u.shipment ? `For shipment ${u.shipment.number}` : 'Allocated') : u.status === 'consumed' ? 'Used in processing' : humanize(u.status)}</StatusCell></Td>
                  <Td className="font-mono text-xs">{u.tagNumber}</Td><Td>{u.material?.name}</Td><Td className="capitalize">{humanize(u.form)}</Td>
                  <Td className="text-right tabular-nums">{n(u.weight)}</Td>
                  {seesCost ? <Td className="text-right tabular-nums">{money(u.costCents)}</Td> : null}
                  <Td>{u.location || '—'}{u.listing ? <div className="text-xs text-muted-foreground">Listed: {u.listing.title}</div> : null}</Td>
                  <Td className="text-right">{manage && !gone ? <CommandDialog label="Move" variant="flat" title={`Move ${u.tagNumber}`} fixed={{ unitId: u.id }} action={moveUnitAction} submitLabel="Save" fields={[{ name: 'location', label: 'Where it is kept now', required: true, defaultValue: u.location }]} /> : null}</Td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty>{gone ? 'No unit has shipped or been used yet.' : 'No tagged units. Tag a bale or pallet to track it on its own, or tick “make a tagged unit” on a processing run.'}</Empty>}
        </Section>
      ) : null}

      {tab === 'work' ? (!work?.ok ? <Notice tone="alert">{work?.error}</Notice> : (
        <>
          <Section title="Processing runs" count={work.data.processingRuns.length} actions={manage ? (
            <CommandDialog label="Record a run" variant="primary" title="Record a processing run" fixed={{ yardId: yard.id }} action={processingRunAction} submitLabel="Post run" description="What went into the baler, shear or sorting line and what came out. The cost of the inputs (plus any processing cost) moves to the outputs by weight; the difference in weight is recorded as loss."
              fields={[{ name: 'kind', label: 'Kind of run', type: 'select', required: true, defaultValue: 'bale', options: RUNS },
                { name: 'inputs', label: 'Went in', type: 'rows', required: true, addLabel: 'Add a material in', columns: lineCols },
                { name: 'outputs', label: 'Came out', type: 'rows', required: true, addLabel: 'Add a material out', columns: [...lineCols, { name: 'makeUnit', label: 'Make a tagged unit', type: 'checkbox' }] },
                { name: 'cost', label: 'Processing cost ($)', type: 'money' }, { name: 'notes', label: 'Notes' }]} />) : undefined}>
            {work.data.processingRuns.length ? (
              <DataTable label="Processing runs" head={[{ label: 'Posted' }, { label: 'Kind' }, { label: 'Went in' }, { label: 'Came out' }, { label: 'Loss', className: 'text-right' }, { label: 'By' }]}>
                {work.data.processingRuns.map((r) => (
                  <tr key={r.id}>
                    <Td className="whitespace-nowrap">{dateTimeIn(r.postedAt, yard.timezone)}</Td><Td className="capitalize">{humanize(r.kind)}</Td>
                    <Td className="max-w-64 whitespace-normal text-xs">{(r.inputs || []).map((l) => `${name(l.materialId)} ${n(l.weight)}`).join(', ')}</Td>
                    <Td className="max-w-64 whitespace-normal text-xs">{(r.outputs || []).map((l) => `${name(l.materialId)} ${n(l.weight)}`).join(', ')}{r.notes ? <div className="text-muted-foreground">{r.notes}</div> : null}</Td>
                    <Td className="text-right tabular-nums">{n(r.lossWeight)}</Td><Td>{r.operator?.name || '—'}</Td>
                  </tr>
                ))}
              </DataTable>
            ) : <Empty>No processing runs have been recorded.</Empty>}
          </Section>
          <Section title="Transfers between yards" count={work.data.yardTransfers.length} actions={manage && others.length ? (
            <CommandDialog label="Send to another yard" variant="primary" title={`Send material from ${yard.name}`} fixed={{ yardId: yard.id }} action={sendTransferAction} submitLabel="Send"
              fields={[{ name: 'toYardId', label: 'To yard', type: 'select', required: true, options: others.map((y) => ({ value: y.id, label: y.name })) }, { name: 'lines', label: 'What is on the truck', type: 'rows', required: true, addLabel: 'Add a material', columns: lineCols }]} />) : undefined}>
            {work.data.yardTransfers.length ? (
              <DataTable label="Transfers" head={[{ label: 'Status' }, { label: 'Sent' }, { label: 'From' }, { label: 'To' }, { label: 'Material' }, { label: '' }]}>
                {work.data.yardTransfers.map((t) => (
                  <tr key={t.id}>
                    <Td><StatusCell tone={tone[t.status] || 'off'}>{humanize(t.status)}</StatusCell></Td>
                    <Td className="whitespace-nowrap">{dateTimeIn(t.sentAt, yard.timezone)}</Td><Td>{t.fromYard?.name}</Td><Td>{t.toYard?.name}</Td>
                    <Td className="max-w-72 whitespace-normal text-xs">{(t.lines || []).map((l) => `${name(l.materialId)} ${n(l.weight)}${l.receivedWeight && l.receivedWeight !== l.weight ? ` (received ${n(l.receivedWeight)})` : ''}`).join(', ')}{t.unitsCount ? ` · ${t.unitsCount} tagged units` : ''}</Td>
                    <Td className="text-right">{t.status === 'in_transit' && t.toYard?.id === yard.id && (manage || role.canManageTickets) ? (
                      <CommandDialog label="Receive" variant="primary" title={`Receive the transfer from ${t.fromYard?.name}`} fixed={{ transferId: t.id }} action={receiveTransferAction} submitLabel="Receive" description="Enter the weight that actually arrived. A difference from what was sent is recorded on the transfer."
                        fields={(t.lines || []).map((l) => ({ name: `w:${l.materialId}`, label: `${name(l.materialId)} received`, type: 'number' as const, required: true, defaultValue: l.weight }))} />
                    ) : t.status === 'in_transit' ? <span className="text-xs text-muted-foreground">Received at {t.toYard?.name}</span> : null}</Td>
                  </tr>
                ))}
              </DataTable>
            ) : <Empty>{others.length ? 'Nothing has moved between yards.' : 'Transfers appear here once the business has a second yard.'}</Empty>}
          </Section>
        </>
      )) : null}

      {tab === 'movements' ? (
        <Section title={materialId ? `Movements of ${name(materialId)}` : 'All movements'} count={movements?.ok ? movements.data.inventoryMovementsCount : undefined} actions={materialId ? <PillLink size="sm" variant="flat" href={href('movements')}>Show all materials</PillLink> : undefined}>
          {!movements?.ok ? <Notice tone="alert">{movements?.error}</Notice> : movements.data.inventoryMovements.length ? (
            <DataTable label="Movements" head={[{ label: 'When' }, { label: 'Material' }, { label: 'What' }, { label: 'Change', className: 'text-right' }, { label: 'Left after', className: 'text-right' }, ...(seesCost ? [{ label: 'Cost', className: 'text-right' }] : []), { label: 'By' }]}>
              {movements.data.inventoryMovements.map((m) => (
                <tr key={m.id}>
                  <Td className="whitespace-nowrap">{dateTimeIn(m.occurredAt, yard.timezone)}</Td><Td>{m.material?.name}</Td>
                  <Td className="max-w-72 whitespace-normal">{MOVE[m.kind] || humanize(m.kind)}{m.ticket ? <> · <Link className="underline underline-offset-4" href={`/dashboard/platform/scale-house/${m.ticket.id}`}>{m.ticket.displayNumber}</Link></> : null}{m.unit ? ` · tag ${m.unit.tagNumber}` : ''}{m.reason ? <div className="text-xs text-muted-foreground">{m.reason}</div> : null}</Td>
                  <Td className={`text-right tabular-nums ${Number(m.weightDelta) < 0 ? 'text-muted-foreground' : ''}`}>{signed(m.weightDelta)}</Td>
                  <Td className="text-right tabular-nums">{n(m.weightAfter)}</Td>
                  {seesCost ? <Td className="text-right tabular-nums">{m.costDeltaCents === null ? '—' : money(m.costDeltaCents)}</Td> : null}
                  <Td>{m.createdBy?.name || '—'}</Td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty>No stock has moved yet.</Empty>}
          {movements?.ok ? <Pager label="Pages" page={page} pages={Math.max(1, Math.ceil(movements.data.inventoryMovementsCount / 100))} prev={page > 1 ? href('movements', { ...(materialId ? { material: materialId } : {}), page: String(page - 1) }) : null} next={page * 100 < movements.data.inventoryMovementsCount ? href('movements', { ...(materialId ? { material: materialId } : {}), page: String(page + 1) }) : null} /> : null}
        </Section>
      ) : null}
    </>,
  );
}
