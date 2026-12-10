import Link from 'next/link';
import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { DataTable, Empty, Notice, PageHeader, PillLink, Readouts, Restricted, Section, StatusCell, StatusTabs, Td, Track, liveStamp, type Tone } from '@/features/platform/lib/ui';
import { getStaffContext, pickYard } from '@/features/platform/lib/staff';
import { YardSwitcher } from '@/features/platform/lib/YardSwitcher';
import { CommandDialog, type CommandField } from '@/features/platform/lib/CommandDialog';
import { titleCase as humanize, money } from '@/features/platform/lib/format';
import { accrueRentalsAction, addContainerAction, approveRequestAction, assignJobAction, cancelJobAction, declineRequestAction, failJobAction, getDispatch, quoteRequestAction, saveTruckAction, scheduleJobAction, setContainerStatusAction } from '../actions';
import type { JobCard, RequestRow } from '../types';

type Props = { searchParams?: Promise<Record<string, string | string[] | undefined>> };
const BASE = '/dashboard/platform/dispatch';
const TABS = ['requests', 'board', 'containers', 'trucks'] as const;
const KIND: Record<string, string> = { deliver: 'Deliver a container', swap: 'Swap a container', pickup: 'Pick up a full container', remove: 'Remove a container', live_load: 'Live load', public_pickup: 'Pickup from the public', deliver_to_buyer: 'Deliver to a buyer' };
const tone: Record<string, Tone> = { requested: 'wait', awaiting_payment: 'wait', approved: 'info', scheduled: 'info', completed: 'live', declined: 'off', cancelled: 'off', planned: 'wait', assigned: 'info', en_route: 'live', on_site: 'live', failed: 'alert', in_yard: 'live', at_customer: 'info', in_transit: 'wait', maintenance: 'alert' };
const TRUCK_KINDS = ['roll_off', 'lugger', 'flatbed', 'box', 'tractor'].map((k) => ({ value: k, label: humanize(k) }));
const day = (v: string | null, tz?: string | null) => (v ? new Date(v).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: tz || 'UTC' }) : '—');
const ymd = (v: string | null) => (v ? new Date(v).toISOString().slice(0, 10) : '');

export async function DispatchPage({ searchParams }: Props) {
  const params = (await searchParams) || {};
  const breadcrumbs = [{ type: 'link' as const, label: 'Dashboard', href: '/dashboard' }, { type: 'page' as const, label: 'Dispatch' }];
  const shell = (body: React.ReactNode) => <PageContainer title="Dispatch" breadcrumbs={breadcrumbs}><div className="flex flex-col gap-6 p-4 md:p-6">{body}</div></PageContainer>;
  const ctx = await getStaffContext();
  if (!ctx.ok) return shell(<Notice tone="alert">{ctx.error}</Notice>);
  if (!ctx.role.canManageDispatch) return shell(<Restricted>Your role doesn’t include dispatch.</Restricted>);
  const yard = pickYard(ctx.yards, params.yard);
  if (!yard) return shell(<Restricted>You are not assigned to a yard yet. A manager can add you to a yard under Team.</Restricted>);

  const tab = (TABS as readonly string[]).includes(String(params.tab)) ? String(params.tab) : 'requests';
  const closed = params.show === 'closed';
  const href = (t: string, extra: Record<string, string> = {}) => `${BASE}?${new URLSearchParams({ yard: yard.id, tab: t, ...extra }).toString()}`;
  const r = await getDispatch(yard.id, closed);
  if (!r.ok) return shell(<Notice tone="alert">{r.error}</Notice>);
  const { serviceRequests: requests, dispatchJobBoard: jobs, containers, trucks, dispatchDrivers: drivers, containerTypes } = r.data;
  const live = jobs.filter((j) => ['planned', 'assigned', 'en_route', 'on_site'].includes(j.status));
  const recent = jobs.filter((j) => !live.includes(j));
  const free = containers.filter((c) => c.status === 'in_yard');
  const out = containers.filter((c) => c.status === 'at_customer');
  const today = new Date().toLocaleDateString('en-CA', { timeZone: yard.timezone || 'UTC' });

  const driverField: CommandField = { name: 'driverId', label: 'Driver', type: 'select', options: drivers.map((d) => ({ value: d.id, label: d.name })) };
  const truckField: CommandField = { name: 'truckId', label: 'Truck', type: 'select', options: trucks.filter((t) => t.isActive).map((t) => ({ value: t.id, label: `${t.name}${t.plate ? ` (${t.plate})` : ''}` })) };
  const dropField = (typeId: string | null | undefined): CommandField => ({ name: 'dropContainerId', label: 'Container to drop', type: 'select', help: 'Only containers free in the yard are listed.', options: free.filter((c) => !typeId || c.type?.id === typeId).map((c) => ({ value: c.id, label: `${c.number} · ${c.type?.name || ''}` })) });
  const drops = (kind: string) => kind === 'deliver' || kind === 'swap';
  const who = (q: RequestRow) => q.account?.name || (q.seller ? `${q.seller.firstName} ${q.seller.lastName}` : '—');

  const jobActions = (j: JobCard) => (
    <Track wrap>
      {['planned', 'assigned'].includes(j.status) ? (
        <>
          <CommandDialog label={j.status === 'planned' ? 'Assign' : 'Reassign'} variant={j.status === 'planned' ? 'primary' : 'raised'} title={`Assign job ${j.number}`} fixed={{ jobId: j.jobId }} action={assignJobAction} submitLabel="Save"
            description="A job is ready for the driver once it has a driver, a truck and (for a delivery or swap) a container."
            fields={[{ ...driverField, defaultValue: j.driverId || '' }, { ...truckField, defaultValue: j.truckId || '' }, ...(drops(j.kind) && !j.dropContainerNumber ? [dropField(j.containerTypeId)] : [])]} />
          <CommandDialog label="Cancel" variant="flat" title={`Cancel job ${j.number}`} fixed={{ jobId: j.jobId }} action={cancelJobAction} submitLabel="Cancel job" description="The request goes back to approved so it can be scheduled again." fields={[{ name: 'reason', label: 'Reason', required: true }]} />
        </>
      ) : ['en_route', 'on_site'].includes(j.status) ? (
        <CommandDialog label="Mark failed" variant="flat" title={`Job ${j.number} failed`} fixed={{ jobId: j.jobId }} action={failJobAction} submitLabel="Mark failed" description="Use this when the driver could not do the job (blocked, nobody on site). The request goes back to approved."
          fields={[{ name: 'reason', label: 'What happened', required: true }, { name: 'chargeDryRun', label: 'Charge the account the dry-run fee', type: 'checkbox' }]} />
      ) : null}
    </Track>
  );
  const jobTable = (rows: JobCard[], label: string) => (
    <DataTable label={label} head={[{ label: 'Status' }, { label: 'Day' }, { label: 'Job' }, { label: 'Customer and place' }, { label: 'Driver and truck' }, { label: 'Containers' }, { label: '' }]}>
      {rows.map((j) => (
        <tr key={j.jobId}>
          <Td><StatusCell tone={tone[j.status] || 'off'}>{humanize(j.status)}</StatusCell></Td>
          <Td className="whitespace-nowrap">{day(j.scheduledDate, 'UTC')}</Td>
          <Td className="whitespace-nowrap">No. {j.number}<div className="text-xs text-muted-foreground">{KIND[j.kind] || humanize(j.kind)}</div></Td>
          <Td className="max-w-72 whitespace-normal">{j.customerName || '—'}<div className="text-xs text-muted-foreground">{j.address}</div>{j.failureReason ? <div className="text-xs text-destructive">{j.failureReason}</div> : null}</Td>
          <Td>{j.driverName || <span className="text-muted-foreground">No driver</span>}<div className="text-xs text-muted-foreground">{j.truckName || 'No truck'}</div></Td>
          <Td className="text-xs">{j.dropContainerNumber ? <div>Drop {j.dropContainerNumber}</div> : drops(j.kind) ? <div className="text-muted-foreground">Drop: {j.containerTypeName || 'not chosen'}</div> : null}{j.pickContainerNumber ? <div>Pick up {j.pickContainerNumber}</div> : null}</Td>
          <Td className="text-right">{jobActions(j)}</Td>
        </tr>
      ))}
    </DataTable>
  );

  return shell(
    <>
      <PageHeader title="Dispatch" tone="live" meta={<>{yard.name} · updated {liveStamp(new Date(), yard.timezone)}</>} actions={<YardSwitcher yards={ctx.yards} yardId={yard.id} />} />
      <Readouts items={[
        { label: 'Requests to answer', value: closed ? '—' : requests.filter((q) => q.status === 'requested').length, tone: 'wait' },
        { label: 'To schedule', value: closed ? '—' : requests.filter((q) => q.status === 'approved').length, tone: 'info' },
        { label: 'Jobs to do', value: live.length, tone: 'live' },
        { label: 'Containers out', value: `${out.length} of ${containers.length}` },
        { label: 'Free in yard', value: free.length },
      ]} />
      <StatusTabs label="Dispatch" current={tab} hrefFor={(t) => href(t)} tabs={[{ value: 'requests', label: 'Requests', count: closed ? undefined : requests.length }, { value: 'board', label: 'Jobs', count: live.length }, { value: 'containers', label: 'Containers', count: containers.length }, { value: 'trucks', label: 'Trucks', count: trucks.length }]} />

      {tab === 'requests' ? (
        <Section title={closed ? 'Scheduled and closed requests' : 'Requests waiting'} actions={<PillLink size="sm" variant="flat" href={href('requests', closed ? {} : { show: 'closed' })}>{closed ? 'Show waiting' : 'Show scheduled and closed'}</PillLink>}>
          {requests.length ? (
            <DataTable label="Service requests" head={[{ label: 'Status' }, { label: 'Request' }, { label: 'Customer and place' }, { label: 'Wanted' }, { label: 'Fee', className: 'text-right' }, { label: '' }]}>
              {requests.map((q) => {
                const quoted = q.kind === 'public_pickup' && (q.feeCents > 0 || q.quoteNote || q.quoteAcceptedAt);
                return (
                  <tr key={q.id}>
                    <Td><StatusCell tone={tone[q.status] || 'off'}>{q.status === 'requested' && q.kind === 'public_pickup' ? (q.quoteAcceptedAt ? 'Quote accepted' : quoted ? 'Quoted' : 'Needs a quote') : humanize(q.status)}</StatusCell></Td>
                    <Td className="whitespace-nowrap">No. {q.number}<div className="text-xs text-muted-foreground">{KIND[q.kind] || humanize(q.kind)}</div></Td>
                    <Td className="max-w-80 whitespace-normal">
                      {q.account ? <Link className="underline-offset-4 hover:underline" href={`/dashboard/platform/accounts/${q.account.id}`}>{q.account.name}</Link> : who(q)}{q.seller?.phone ? ` · ${q.seller.phone}` : ''}
                      <div className="text-xs text-muted-foreground">{q.site ? [q.site.name, q.site.addressLine1, q.site.city].filter(Boolean).join(', ') : ''}</div>
                      {q.itemsDescription || q.accessNotes ? <div className="text-xs">{[q.itemsDescription, q.accessNotes].filter(Boolean).join(' · ')}</div> : null}
                      {q.decisionReason ? <div className="text-xs text-muted-foreground">Reason: {q.decisionReason}</div> : null}
                    </Td>
                    <Td className="whitespace-nowrap">{day(q.preferredDate, 'UTC')}{q.preferredWindow && q.preferredWindow !== 'any' ? `, ${q.preferredWindow}` : ''}<div className="text-xs text-muted-foreground">{[q.containerType?.name, q.container ? `container ${q.container.number}` : '', q.material?.name].filter(Boolean).join(' · ')}</div></Td>
                    <Td className="text-right tabular-nums">{money(q.feeCents)}<div className="text-xs text-muted-foreground">{q.chargeToAccount ? 'on account' : q.feeCents ? (q.status === 'awaiting_payment' ? 'not paid yet' : 'by card') : ''}</div></Td>
                    <Td className="text-right">
                      <Track wrap>
                        {q.status === 'requested' && q.kind === 'public_pickup' && !q.quoteAcceptedAt ? (
                          <CommandDialog label={quoted ? 'Change quote' : 'Quote'} variant={quoted ? 'raised' : 'primary'} title={`Quote pickup request ${q.number}`} fixed={{ requestId: q.id }} action={quoteRequestAction} submitLabel="Send quote" description="The customer sees the fee and your note, and accepts online. A fee above zero is paid by card before the pickup is approved."
                            fields={[{ name: 'fee', label: 'Pickup fee ($), 0 for free', type: 'money', required: true, defaultValue: (q.feeCents / 100).toFixed(2) }, { name: 'note', label: 'Note to the customer', type: 'textarea', defaultValue: q.quoteNote }]} />
                        ) : null}
                        {q.status === 'requested' && (q.kind !== 'public_pickup' || q.quoteAcceptedAt) ? <CommandDialog label="Approve" variant="primary" fixed={{ requestId: q.id }} action={approveRequestAction} /> : null}
                        {q.status === 'approved' ? (
                          <CommandDialog label="Schedule" variant="primary" title={`Schedule request ${q.number}`} fixed={{ requestId: q.id }} action={scheduleJobAction} submitLabel="Schedule job" description="Pick the day now; the driver, truck and container can be added here or later on the Jobs tab."
                            fields={[{ name: 'date', label: 'Day', type: 'date', required: true, defaultValue: ymd(q.preferredDate) >= today ? ymd(q.preferredDate) : today }, driverField, truckField, ...(drops(q.kind) ? [dropField(q.containerType?.id)] : [])]} />
                        ) : null}
                        {['requested', 'awaiting_payment', 'approved'].includes(q.status) ? <CommandDialog label="Decline" variant="flat" title={`Decline request ${q.number}`} fixed={{ requestId: q.id }} action={declineRequestAction} submitLabel="Decline request" description="The customer sees the reason. A fee already paid by card is refunded in full." fields={[{ name: 'reason', label: 'Reason', required: true }]} /> : null}
                        {q.job ? <span className="text-xs text-muted-foreground">Job {q.job.number} · {humanize(q.job.status)}</span> : null}
                      </Track>
                    </Td>
                  </tr>
                );
              })}
            </DataTable>
          ) : <Empty>{closed ? 'No scheduled or closed requests.' : 'No request is waiting.'}</Empty>}
        </Section>
      ) : null}

      {tab === 'board' ? (
        <>
          <Section title="Jobs to do" tone="live" count={live.length}>{live.length ? jobTable(live, 'Jobs to do') : <Empty>No jobs are planned. Schedule an approved request to make one.</Empty>}</Section>
          <Section title="Finished in the last 7 days" count={recent.length}>{recent.length ? jobTable(recent, 'Finished jobs') : <Empty>Nothing finished this week.</Empty>}</Section>
        </>
      ) : null}

      {tab === 'containers' ? (
        <Section title="Containers" count={containers.length} actions={
          <Track wrap>
            <CommandDialog label="Charge rentals to date" variant="flat" title="Charge container rentals" action={accrueRentalsAction} submitLabel="Charge rentals" description="Adds a rental charge to each account for every day a container has been on site past its free days, up to today. Days already charged are never charged twice." />
            <CommandDialog label="Add container" variant="primary" title="Add a container" fixed={{ yardId: yard.id }} action={addContainerAction} submitLabel="Add container"
              fields={[{ name: 'number', label: 'Number painted on the container', required: true }, { name: 'typeId', label: 'Type', type: 'select', required: true, options: containerTypes.map((t) => ({ value: t.id, label: t.name })) }, { name: 'notes', label: 'Notes' }]} />
          </Track>}>
          {containers.length ? (
            <DataTable label="Containers" head={[{ label: 'Status' }, { label: 'Number' }, { label: 'Type' }, { label: 'Where' }, { label: 'Days on site', className: 'text-right' }, { label: '' }]}>
              {containers.map((c) => (
                <tr key={c.id}>
                  <Td><StatusCell tone={tone[c.status] || 'off'}>{humanize(c.status)}</StatusCell></Td>
                  <Td className="font-mono text-xs">{c.number}</Td>
                  <Td>{c.type?.name || '—'}</Td>
                  <Td className="max-w-72 whitespace-normal">{c.account ? <Link className="underline-offset-4 hover:underline" href={`/dashboard/platform/accounts/${c.account.id}`}>{c.account.name}</Link> : c.status === 'at_customer' ? 'Customer' : yard.name}{c.site ? <div className="text-xs text-muted-foreground">{[c.site.name, c.site.addressLine1, c.site.city].filter(Boolean).join(', ')}</div> : null}</Td>
                  <Td className="text-right tabular-nums">{c.daysOnSite ?? '—'}</Td>
                  <Td className="text-right">
                    <Track wrap>
                      {c.status === 'in_yard' ? <CommandDialog label="To maintenance" variant="flat" title={`Container ${c.number} to maintenance`} fixed={{ containerId: c.id, status: 'maintenance' }} action={setContainerStatusAction} submitLabel="Move to maintenance" fields={[{ name: 'note', label: 'What needs fixing' }]} /> : null}
                      {c.status === 'maintenance' || c.status === 'in_transit' ? <CommandDialog label="Back in yard" fixed={{ containerId: c.id, status: 'in_yard' }} action={setContainerStatusAction} /> : null}
                      {c.status === 'in_yard' || c.status === 'maintenance' ? <CommandDialog label="Retire" variant="flat" title={`Retire container ${c.number}`} fixed={{ containerId: c.id, status: 'retired' }} action={setContainerStatusAction} submitLabel="Retire" description="A retired container leaves this list for good." fields={[{ name: 'note', label: 'Reason' }]} /> : null}
                    </Track>
                  </Td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty>No containers yet. Add the ones this yard owns.</Empty>}
        </Section>
      ) : null}

      {tab === 'trucks' ? (
        <Section title="Trucks" count={trucks.length} actions={<CommandDialog label="Add truck" variant="primary" title="Add a truck" fixed={{ yardId: yard.id }} action={saveTruckAction} submitLabel="Add truck" fields={[{ name: 'name', label: 'Name', required: true, placeholder: 'Roll-off 2' }, { name: 'plate', label: 'Plate' }, { name: 'kind', label: 'Kind', type: 'select', required: true, defaultValue: 'roll_off', options: TRUCK_KINDS }]} />}>
          {trucks.length ? (
            <DataTable label="Trucks" head={[{ label: 'Status' }, { label: 'Name' }, { label: 'Plate' }, { label: 'Kind' }, { label: '' }]}>
              {trucks.map((t) => (
                <tr key={t.id}>
                  <Td><StatusCell tone={t.isActive ? 'live' : 'off'}>{t.isActive ? 'In service' : 'Out of service'}</StatusCell></Td>
                  <Td>{t.name}</Td><Td className="font-mono text-xs">{t.plate || '—'}</Td><Td className="capitalize">{humanize(t.kind)}</Td>
                  <Td className="text-right"><CommandDialog label="Edit" variant="flat" title={`Edit ${t.name}`} fixed={{ truckId: t.id }} action={saveTruckAction} submitLabel="Save" fields={[{ name: 'name', label: 'Name', required: true, defaultValue: t.name }, { name: 'plate', label: 'Plate', defaultValue: t.plate }, { name: 'kind', label: 'Kind', type: 'select', required: true, defaultValue: t.kind, options: TRUCK_KINDS }, { name: 'isActive', label: 'In service', type: 'checkbox', defaultValue: String(t.isActive) }]} /></Td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty>No trucks yet.</Empty>}
        </Section>
      ) : null}
    </>,
  );
}
