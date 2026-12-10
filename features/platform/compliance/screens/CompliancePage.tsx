import Link from 'next/link';
import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DataTable, Empty, Notice, PageHeader, Pager, PillLink, Restricted, Section, StatusCell, StatusTabs, Td, Track, liveStamp, pillClass, selectClass, type Tone } from '@/features/platform/lib/ui';
import { getStaffContext, pickYard } from '@/features/platform/lib/staff';
import { YardSwitcher } from '@/features/platform/lib/YardSwitcher';
import { ListSearch } from '@/features/platform/accounts/components/ListSearch';
import { CommandDialog } from '@/features/platform/lib/CommandDialog';
import { dateTimeIn, titleCase as humanize, money } from '@/features/platform/lib/format';
import { addDoNotBuyAction, generateReportAction, getAlerts, getAudit, getDoNotBuy, getHolds, getMaterialChoices, getReports, lookup, markSubmittedAction, policeHoldAction, releaseHoldAction, saveAlertAction, seizeAction, setAlertActiveAction, setDoNotBuyActiveAction } from '../actions';
import { DoNotBuyImport, ReportDownload } from '../components/ComplianceTools';

type Props = { searchParams?: Promise<Record<string, string | string[] | undefined>> };
const BASE = '/dashboard/platform/compliance';
const TABS = ['holds', 'reports', 'do-not-buy', 'alerts', 'lookup', 'log'] as const;
const tone: Record<string, Tone> = { held: 'wait', police_hold: 'alert', released: 'live', seized: 'off', cancelled: 'off', generated: 'wait', submitted: 'live', completed: 'live', settled: 'live', voided: 'off' };
const SOURCES = [{ value: 'yard', label: 'This yard' }, { value: 'law_enforcement', label: 'Law enforcement' }, { value: 'court', label: 'Court' }, { value: 'state_list', label: 'State list' }];
const day = (v: string | null) => (v ? new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '—');
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');

export async function CompliancePage({ searchParams }: Props) {
  const params = (await searchParams) || {};
  const breadcrumbs = [{ type: 'link' as const, label: 'Dashboard', href: '/dashboard' }, { type: 'page' as const, label: 'Compliance' }];
  const shell = (body: React.ReactNode) => <PageContainer title="Compliance" breadcrumbs={breadcrumbs}><div className="flex flex-col gap-6 p-4 md:p-6">{body}</div></PageContainer>;
  const ctx = await getStaffContext();
  if (!ctx.ok) return shell(<Notice tone="alert">{ctx.error}</Notice>);
  if (!ctx.role.canManageCompliance) return shell(<Restricted>Your role doesn’t include compliance.</Restricted>);
  const yard = pickYard(ctx.yards, params.yard);
  if (!yard) return shell(<Restricted>You are not assigned to a yard yet. A manager can add you to a yard under Team.</Restricted>);

  const tab = (TABS as readonly string[]).includes(one(params.tab)) ? one(params.tab) : 'holds';
  const closed = params.show === 'closed';
  const page = Math.max(1, Number.parseInt(one(params.page) || '1', 10) || 1);
  const href = (t: string, extra: Record<string, string> = {}) => `${BASE}?${new URLSearchParams({ yard: yard.id, tab: t, ...extra }).toString()}`;
  const tz = yard.timezone;
  const today = new Date().toLocaleDateString('en-CA', { timeZone: tz || 'UTC' });
  const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString('en-CA', { timeZone: tz || 'UTC' });
  const header = (
    <>
      <PageHeader title="Compliance" tone="live" meta={<>{yard.name} · updated {liveStamp(new Date(), tz)}</>} actions={<YardSwitcher yards={ctx.yards} yardId={yard.id} />} />
      <StatusTabs label="Compliance" current={tab} hrefFor={(t) => href(t)} tabs={[{ value: 'holds', label: 'Holds' }, { value: 'reports', label: 'Daily reports' }, { value: 'do-not-buy', label: 'Do-not-buy list' }, { value: 'alerts', label: 'Theft alerts' }, { value: 'lookup', label: 'Ticket lookup' }, { value: 'log', label: 'Audit log' }]} />
    </>
  );

  if (tab === 'holds') {
    const r = await getHolds(yard.id, closed);
    return shell(<>{header}{!r.ok ? <Notice tone="alert">{r.error}</Notice> : (
      <Section title={closed ? 'Released and seized' : 'Material on hold'} count={r.data.holdTags.length} actions={<PillLink size="sm" variant="flat" href={href('holds', closed ? {} : { show: 'closed' })}>{closed ? 'Show material on hold' : 'Show released and seized'}</PillLink>}>
        {r.data.holdTags.length ? (
          <DataTable label="Holds" head={[{ label: 'Status' }, { label: 'Ticket' }, { label: 'Seller' }, { label: 'Material' }, { label: 'Weight', className: 'text-right' }, { label: closed ? 'Closed' : 'Free on' }, { label: '' }]}>
            {r.data.holdTags.map((h) => (
              <tr key={h.id}>
                <Td><StatusCell tone={tone[h.status] || 'off'}>{h.status === 'held' ? 'Held' : humanize(h.status)}</StatusCell></Td>
                <Td>{h.ticket ? <Link className="underline underline-offset-4" href={`/dashboard/platform/scale-house/${h.ticket.id}`}>{h.ticket.displayNumber}</Link> : '—'}</Td>
                <Td>{h.ticket?.seller ? `${h.ticket.seller.firstName} ${h.ticket.seller.lastName}` : '—'}</Td>
                <Td>{h.material?.name}</Td><Td className="text-right tabular-nums">{Number(h.weight).toLocaleString('en-US')}</Td>
                <Td className="max-w-64 whitespace-normal">{closed ? dateTimeIn(h.releasedAt, tz) : h.status === 'police_hold' ? 'When the agency says' : dateTimeIn(h.releaseAt, tz)}
                  {h.agency || h.caseNumber ? <div className="text-xs text-muted-foreground">{[h.agency, h.caseNumber ? `case ${h.caseNumber}` : ''].filter(Boolean).join(' · ')}</div> : null}
                  {h.releaseReason ? <div className="text-xs text-muted-foreground">{h.releaseReason}{h.releasedBy ? ` · ${h.releasedBy.name}` : ''}</div> : null}</Td>
                <Td className="text-right">
                  <Track wrap>
                    {h.status === 'held' ? <CommandDialog label="Police hold" title={`Police hold on ${h.material?.name}`} fixed={{ holdTagId: h.id }} action={policeHoldAction} submitLabel="Place police hold" description="The material stays put and the seller is not paid until the agency releases it." fields={[{ name: 'agency', label: 'Agency', required: true }, { name: 'caseNumber', label: 'Case number' }, { name: 'reason', label: 'Reason', required: true }]} /> : null}
                    {h.status === 'held' || h.status === 'police_hold' ? <CommandDialog label="Release" variant={h.status === 'police_hold' ? 'primary' : 'flat'} title={`Release ${h.material?.name}`} fixed={{ holdTagId: h.id }} action={releaseHoldAction} submitLabel="Release" description={h.status === 'police_hold' ? 'Release only when the agency has cleared it. The seller’s payout becomes ready to pay.' : 'An early release is allowed only where this yard’s rules permit it.'} fields={[{ name: 'reason', label: 'Reason', required: true }, ...(h.status === 'police_hold' ? [{ name: 'caseNumber', label: 'Case number', required: !h.caseNumber, defaultValue: h.caseNumber }] : [])]} /> : null}
                    {h.status === 'police_hold' ? <CommandDialog label="Seized" variant="flat" title={`${h.material?.name} seized`} fixed={{ holdTagId: h.id }} action={seizeAction} submitLabel="Record seizure" description="The material leaves stock and the seller’s payout for it is cancelled. This cannot be undone." fields={[{ name: 'caseNumber', label: 'Case number', required: true, defaultValue: h.caseNumber }, { name: 'reason', label: 'Reason', required: true }]} /> : null}
                  </Track>
                </Td>
              </tr>
            ))}
          </DataTable>
        ) : <Empty>{closed ? 'Nothing has been released or seized.' : 'No material is on hold at this yard.'}</Empty>}
      </Section>
    )}</>);
  }

  if (tab === 'reports') {
    const r = await getReports(yard.id);
    return shell(<>{header}{!r.ok ? <Notice tone="alert">{r.error}</Notice> : (
      <Section title="Daily purchase reports" count={r.data.complianceReports.length} actions={
        <CommandDialog label="Make a report" variant="primary" title="Make the report for a day" fixed={{ yardId: yard.id }} action={generateReportAction} submitLabel="Make report" description="Lists every purchase from a seller that day with the details this yard’s rules ask for. Making it again for the same day replaces it, until it is marked as submitted."
          fields={[{ name: 'reportDate', label: 'Day', type: 'date', required: true, defaultValue: yesterday }]} />}>
        {r.data.complianceReports.length ? (
          <DataTable label="Daily reports" head={[{ label: 'Status' }, { label: 'Day' }, { label: 'Tickets', className: 'text-right' }, { label: 'Made' }, { label: 'Submitted' }, { label: '' }]}>
            {r.data.complianceReports.map((x) => (
              <tr key={x.id}>
                <Td><StatusCell tone={tone[x.status] || 'off'}>{x.status === 'generated' ? 'To submit' : 'Submitted'}</StatusCell></Td>
                <Td className="whitespace-nowrap">{day(`${x.reportDate}T00:00:00Z`)}</Td><Td className="text-right tabular-nums">{x.ticketCount ?? 0}</Td>
                <Td>{dateTimeIn(x.createdAt, tz)}<div className="text-xs text-muted-foreground">{x.generatedBy?.name}</div></Td>
                <Td className="max-w-64 whitespace-normal">{x.submittedAt ? dateTimeIn(x.submittedAt, tz) : '—'}<div className="text-xs text-muted-foreground">{[x.submittedBy?.name, x.submissionNote].filter(Boolean).join(' · ')}</div></Td>
                <Td className="text-right"><Track wrap>
                  <ReportDownload reportId={x.id} fileName={`${yard.code}-purchases-${x.reportDate}.csv`} />
                  {x.status === 'generated' ? <CommandDialog label="Mark submitted" title={`Report for ${day(`${x.reportDate}T00:00:00Z`)} submitted`} fixed={{ reportId: x.id }} action={markSubmittedAction} submitLabel="Mark submitted" description="Do this after you have sent the file to the agency. A submitted report is locked." fields={[{ name: 'note', label: 'How it was sent, or a confirmation number' }]} /> : null}
                </Track></Td>
              </tr>
            ))}
          </DataTable>
        ) : <Empty>No report has been made for this yard yet. Make one for yesterday ({yesterday}) or today ({today}).</Empty>}
      </Section>
    )}</>);
  }

  if (tab === 'do-not-buy') {
    const r = await getDoNotBuy(one(params.q), closed);
    return shell(<>{header}{!r.ok ? <Notice tone="alert">{r.error}</Notice> : (
      <>
        <Section title={closed ? 'Removed from the list' : 'Do-not-buy list'} count={r.data.doNotBuyEntriesCount} actions={
          <Track wrap>
            <PillLink size="sm" variant="flat" href={href('do-not-buy', closed ? {} : { show: 'closed' })}>{closed ? 'Show the list' : 'Show removed'}</PillLink>
            <CommandDialog label="Add a person or vehicle" variant="primary" title="Add to the do-not-buy list" action={addDoNotBuyAction} submitLabel="Add to list" description="The scale house is stopped from opening a ticket for a seller or vehicle that matches."
              fields={[{ name: 'firstName', label: 'First name' }, { name: 'lastName', label: 'Last name' }, { name: 'dateOfBirth', label: 'Date of birth', type: 'date' }, { name: 'idNumber', label: 'ID number' }, { name: 'plate', label: 'Vehicle plate' }, { name: 'source', label: 'Who says so', type: 'select', required: true, defaultValue: 'yard', options: SOURCES }, { name: 'reason', label: 'Reason', required: true }, { name: 'expiresOn', label: 'Ends on', type: 'date', help: 'Leave empty for no end date.' }]} />
          </Track>}>
          <div className="mb-3"><ListSearch label="Search the do-not-buy list" placeholder="Name, ID number or plate" /></div>
          {r.data.doNotBuyEntries.length ? (
            <DataTable label="Do-not-buy list" head={[{ label: 'Name' }, { label: 'Born' }, { label: 'ID number' }, { label: 'Plate' }, { label: 'From' }, { label: 'Reason' }, { label: 'Ends' }, { label: '' }]}>
              {r.data.doNotBuyEntries.map((e) => (
                <tr key={e.id}>
                  <Td>{[e.firstName, e.lastName].filter(Boolean).join(' ') || '—'}</Td><Td className="whitespace-nowrap">{e.dateOfBirth ? day(e.dateOfBirth) : '—'}</Td>
                  <Td className="font-mono text-xs">{e.idNumber || '—'}</Td><Td className="font-mono text-xs">{e.plate || '—'}</Td>
                  <Td>{SOURCES.find((s) => s.value === e.source)?.label || humanize(e.source)}<div className="text-xs text-muted-foreground">{e.addedBy?.name}</div></Td>
                  <Td className="max-w-64 whitespace-normal">{e.reason}</Td><Td className="whitespace-nowrap">{e.expiresOn ? day(e.expiresOn) : 'No end'}</Td>
                  <Td className="text-right">{e.isActive ? <CommandDialog label="Remove" variant="flat" title="Remove from the list" fixed={{ entryId: e.id, active: 'false' }} action={setDoNotBuyActiveAction} submitLabel="Remove" description="The yard can buy from this person or vehicle again. The entry is kept under “Show removed”." /> : <CommandDialog label="Put back" fixed={{ entryId: e.id, active: 'true' }} action={setDoNotBuyActiveAction} />}</Td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty>{one(params.q) ? 'Nobody on the list matches.' : closed ? 'Nothing has been removed.' : 'The list is empty.'}</Empty>}
        </Section>
        {!closed ? <DoNotBuyImport /> : null}
      </>
    )}</>);
  }

  if (tab === 'alerts') {
    const r = await getAlerts();
    return shell(<>{header}{!r.ok ? <Notice tone="alert">{r.error}</Notice> : (
      <Section title="Theft alerts" count={r.data.theftAlerts.length} actions={
        <CommandDialog label="Add an alert" variant="primary" title="Add a theft alert" action={saveAlertAction} submitLabel="Add alert" description="The scale operator sees a warning when a ticket line is for the material, or its name contains one of the keywords."
          fields={[{ name: 'title', label: 'What was stolen', required: true, placeholder: 'Copper ground bars from substation' }, { name: 'description', label: 'Details to look for', type: 'textarea' }, { name: 'materialId', label: 'Material', type: 'select', options: r.data.materials.map((m) => ({ value: m.id, label: m.name })) }, { name: 'keywords', label: 'Keywords, separated by commas', placeholder: 'copper, wire' }, { name: 'agency', label: 'Agency' }, { name: 'contact', label: 'Who to call' }, { name: 'expiresOn', label: 'Ends on', type: 'date' }]} />}>
        {r.data.theftAlerts.length ? (
          <DataTable label="Theft alerts" head={[{ label: 'Status' }, { label: 'Alert' }, { label: 'Matches' }, { label: 'Agency' }, { label: 'Reported' }, { label: '' }]}>
            {r.data.theftAlerts.map((a) => {
              const live = a.isActive && (!a.expiresOn || new Date(a.expiresOn) > new Date());
              return (
                <tr key={a.id}>
                  <Td><StatusCell tone={live ? 'alert' : 'off'}>{live ? 'Active' : a.isActive ? 'Ended' : 'Switched off'}</StatusCell></Td>
                  <Td className="max-w-80 whitespace-normal">{a.title}<div className="text-xs text-muted-foreground">{a.description}</div></Td>
                  <Td className="max-w-56 whitespace-normal text-xs">{[...a.materials.map((m) => m.name), a.keywords ? `keywords: ${a.keywords}` : ''].filter(Boolean).join(' · ') || '—'}</Td>
                  <Td>{a.agency || '—'}<div className="text-xs text-muted-foreground">{a.contact}</div></Td>
                  <Td className="whitespace-nowrap">{day(a.reportedOn)}<div className="text-xs text-muted-foreground">{a.expiresOn ? `ends ${day(a.expiresOn)}` : ''}</div></Td>
                  <Td className="text-right"><CommandDialog label={a.isActive ? 'Switch off' : 'Switch on'} variant="flat" fixed={{ alertId: a.id, active: a.isActive ? 'false' : 'true' }} action={setAlertActiveAction} /></Td>
                </tr>
              );
            })}
          </DataTable>
        ) : <Empty>No theft alerts. Add one when the police or another yard reports stolen material.</Empty>}
      </Section>
    )}</>);
  }

  if (tab === 'lookup') {
    const q = { name: one(params.name), idNumber: one(params.idNumber), plate: one(params.plate), materialId: one(params.materialId), from: one(params.from), to: one(params.to) };
    const asked = Object.values(q).some(Boolean);
    const [r, m] = await Promise.all([asked ? lookup(q) : null, getMaterialChoices()]);
    const materials = m.ok ? m.data.materials : [];
    return shell(<>{header}
      <Section title="Find tickets for the police">
        <form method="get" action={BASE} className="grid gap-3 rounded-[6px] border p-3 sm:grid-cols-2 lg:grid-cols-3">
          <input type="hidden" name="yard" value={yard.id} /><input type="hidden" name="tab" value="lookup" />
          <div className="grid gap-1.5"><Label htmlFor="lk-name">Seller name</Label><Input id="lk-name" name="name" defaultValue={q.name} /></div>
          <div className="grid gap-1.5"><Label htmlFor="lk-id">ID number</Label><Input id="lk-id" name="idNumber" defaultValue={q.idNumber} autoComplete="off" /></div>
          <div className="grid gap-1.5"><Label htmlFor="lk-plate">Vehicle plate</Label><Input id="lk-plate" name="plate" defaultValue={q.plate} className="uppercase" /></div>
          <div className="grid gap-1.5"><Label htmlFor="lk-mat">Material</Label><select id="lk-mat" name="materialId" defaultValue={q.materialId} className={selectClass}><option value="">Any</option>{materials.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <div className="grid gap-1.5"><Label htmlFor="lk-from">From day</Label><Input id="lk-from" name="from" type="date" defaultValue={q.from} /></div>
          <div className="grid gap-1.5"><Label htmlFor="lk-to">To day</Label><Input id="lk-to" name="to" type="date" defaultValue={q.to} /></div>
          <div className="sm:col-span-2 lg:col-span-3"><button type="submit" className={pillClass('primary', 'md')}>Search</button></div>
        </form>
      </Section>
      {asked ? (!r?.ok ? <Notice tone="alert">{r?.error}</Notice> : (
        <Section title="Tickets found" count={r.data.policeLookup.length}>
          {r.data.policeLookup.length ? (
            <DataTable label="Tickets found" head={[{ label: 'Status' }, { label: 'Ticket' }, { label: 'Completed' }, { label: 'Seller' }, { label: 'Vehicle' }, { label: 'Material' }, { label: 'Paid', className: 'text-right' }]}>
              {r.data.policeLookup.map((t) => (
                <tr key={t.id}>
                  <Td><StatusCell tone={tone[t.status] || 'off'}>{humanize(t.status)}</StatusCell></Td>
                  <Td><Link className="underline underline-offset-4" href={`/dashboard/platform/scale-house/${t.id}`}>{t.displayNumber}</Link><div className="text-xs text-muted-foreground">{t.yard?.name}</div></Td>
                  <Td className="whitespace-nowrap">{dateTimeIn(t.completedAt, tz)}</Td>
                  <Td>{t.seller ? <Link className="underline-offset-4 hover:underline" href={`/dashboard/platform/sellers/${t.seller.id}`}>{t.seller.firstName} {t.seller.lastName}</Link> : '—'}</Td>
                  <Td className="font-mono text-xs">{[t.vehiclePlate, t.vehiclePlateRegion].filter(Boolean).join(' ') || '—'}</Td>
                  <Td className="max-w-72 whitespace-normal text-xs">{t.lines.map((l) => `${l.materialName} ${Number(l.netWeight).toLocaleString('en-US')}`).join(', ')}</Td>
                  <Td className="text-right tabular-nums">{money(t.totalCents)}</Td>
                </tr>
              ))}
            </DataTable>
          ) : <Empty>No ticket matches. Up to 200 tickets are shown; narrow the dates if you expected more.</Empty>}
        </Section>
      )) : <Empty>Search by at least one of name, ID number, plate, material or dates.</Empty>}
    </>);
  }

  const r = await getAudit(page);
  return shell(<>{header}{!r.ok ? <Notice tone="alert">{r.error}</Notice> : (
    <Section title="Audit log" count={r.data.auditEventsCount}>
      {r.data.auditEvents.length ? (
        <DataTable label="Audit log" head={[{ label: 'When' }, { label: 'Who' }, { label: 'What' }, { label: 'Yard' }, { label: 'Reason' }]}>
          {r.data.auditEvents.map((e) => (
            <tr key={e.id}>
              <Td className="whitespace-nowrap">{dateTimeIn(e.occurredAt, tz)}</Td><Td>{e.actor?.name || 'System'}</Td>
              <Td className="max-w-96 whitespace-normal">{humanize(e.eventType.replace(/\./g, ': '))}</Td>
              <Td>{e.yard?.name || '—'}</Td><Td className="max-w-72 whitespace-normal text-xs">{e.reason || '—'}</Td>
            </tr>
          ))}
        </DataTable>
      ) : <Empty>Nothing has been recorded yet.</Empty>}
      <Pager label="Pages" page={page} pages={Math.max(1, Math.ceil(r.data.auditEventsCount / 100))} prev={page > 1 ? href('log', { page: String(page - 1) }) : null} next={page * 100 < r.data.auditEventsCount ? href('log', { page: String(page + 1) }) : null} />
    </Section>
  )}</>);
}
