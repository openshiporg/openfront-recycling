import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { Empty, Notice, PageHeader, Restricted, Section, StatusCell, Track, liveStamp, type Tone } from '@/features/platform/lib/ui';
import { getStaffContext } from '@/features/platform/lib/staff';
import { CommandDialog } from '@/features/platform/lib/CommandDialog';
import { titleCase as humanize } from '@/features/platform/lib/format';
import { arriveJobAction, completeJobAction, failJobAction, getMyJobs, startJobAction } from '@/features/platform/dispatch/actions';
import type { JobCard } from '@/features/platform/dispatch/types';

const KIND: Record<string, string> = { deliver: 'Deliver a container', swap: 'Swap a container', pickup: 'Pick up a full container', remove: 'Remove a container', live_load: 'Live load', public_pickup: 'Pickup', deliver_to_buyer: 'Deliver to a buyer' };
const tone: Record<string, Tone> = { planned: 'wait', assigned: 'info', en_route: 'live', on_site: 'live', completed: 'live', failed: 'alert', cancelled: 'off' };
const day = (v: string | null) => (v ? new Date(v).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' }) : 'No day set');

/** A driver's own jobs, laid out for a phone: one card per stop with the next step as the big button. */
export async function DriverPage() {
  const breadcrumbs = [{ type: 'link' as const, label: 'Dashboard', href: '/dashboard' }, { type: 'page' as const, label: 'My jobs' }];
  const shell = (body: React.ReactNode) => <PageContainer title="My jobs" breadcrumbs={breadcrumbs}><div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 md:p-6">{body}</div></PageContainer>;
  const ctx = await getStaffContext();
  if (!ctx.ok) return shell(<Notice tone="alert">{ctx.error}</Notice>);
  if (!ctx.role.canDriveJobs) return shell(<Restricted>Your role doesn’t include driving jobs.</Restricted>);
  const r = await getMyJobs();
  if (!r.ok) return shell(<Notice tone="alert">{r.error}</Notice>);
  const jobs = r.data.myDispatchJobs;
  const todo = jobs.filter((j) => ['assigned', 'en_route', 'on_site'].includes(j.status));
  const done = jobs.filter((j) => ['completed', 'failed'].includes(j.status));

  const card = (j: JobCard) => (
    <li key={j.jobId} className="rounded-[6px] border p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-semibold">{KIND[j.kind] || humanize(j.kind)}</p>
          <p className="text-sm text-muted-foreground">Job {j.number} · {day(j.scheduledDate)}{j.truckName ? ` · ${j.truckName}` : ''}</p>
        </div>
        <StatusCell tone={tone[j.status] || 'off'}>{humanize(j.status)}</StatusCell>
      </div>
      <p className="mt-3 text-sm font-medium">{j.customerName || 'Customer'}</p>
      {j.address ? <p className="text-sm"><a className="underline underline-offset-4" href={`https://maps.google.com/?q=${encodeURIComponent(j.address)}`} target="_blank" rel="noreferrer">{j.address}</a></p> : null}
      {j.contact ? <p className="text-sm text-muted-foreground">{j.contact}</p> : null}
      {j.notes ? <p className="mt-2 text-sm">{j.notes}</p> : null}
      {j.dropContainerNumber || j.pickContainerNumber ? <p className="mt-2 text-sm">{j.dropContainerNumber ? <>Drop <span className="font-mono">{j.dropContainerNumber}</span></> : null}{j.dropContainerNumber && j.pickContainerNumber ? ' · ' : ''}{j.pickContainerNumber ? <>Pick up <span className="font-mono">{j.pickContainerNumber}</span></> : null}</p> : null}
      {j.failureReason ? <p className="mt-2 text-sm text-destructive">{j.failureReason}</p> : null}
      {j.signedName || j.driverNotes ? <p className="mt-2 text-sm text-muted-foreground">{[j.signedName ? `Signed by ${j.signedName}` : '', j.driverNotes].filter(Boolean).join(' · ')}</p> : null}
      {['assigned', 'en_route', 'on_site'].includes(j.status) ? (
        <div className="mt-4">
          <Track wrap>
            {j.status === 'assigned' ? <CommandDialog label="Start driving" variant="primary" size="md" fixed={{ jobId: j.jobId }} action={startJobAction} /> : null}
            {j.status === 'en_route' ? <CommandDialog label="I have arrived" variant="primary" size="md" fixed={{ jobId: j.jobId }} action={arriveJobAction} /> : null}
            {j.status === 'on_site' ? (
              <CommandDialog label="Complete job" variant="primary" size="md" title={`Complete job ${j.number}`} fixed={{ jobId: j.jobId }} action={completeJobAction} submitLabel="Complete job" description="Type the numbers painted on the containers so the yard knows exactly which one is where."
                fields={[
                  ...(j.dropContainerNumber ? [{ name: 'dropContainerNumber', label: 'Number of the container you dropped', required: true }] : []),
                  ...(j.pickContainerNumber ? [{ name: 'pickContainerNumber', label: 'Number of the container you picked up', required: true }] : []),
                  { name: 'signedName', label: 'Name of the person on site' }, { name: 'driverNotes', label: 'Notes for the yard', type: 'textarea' as const },
                ]} />
            ) : null}
            {j.status !== 'assigned' ? <CommandDialog label="Could not do it" variant="flat" size="md" title={`Job ${j.number} could not be done`} fixed={{ jobId: j.jobId }} action={failJobAction} submitLabel="Report" fields={[{ name: 'reason', label: 'What happened', type: 'textarea', required: true }]} /> : null}
          </Track>
        </div>
      ) : null}
    </li>
  );

  return shell(
    <>
      <PageHeader title="My jobs" tone="live" meta={<>{ctx.user.name} · updated {liveStamp(new Date(), jobs[0]?.timezone || ctx.yards[0]?.timezone)}</>} />
      <Section title="To do" tone="live" count={todo.length}>{todo.length ? <ul className="flex flex-col gap-3">{todo.map(card)}</ul> : <Empty>No jobs are assigned to you right now.</Empty>}</Section>
      <Section title="Done in the last 7 days" count={done.length}>{done.length ? <ul className="flex flex-col gap-3">{done.map(card)}</ul> : <Empty>Nothing finished this week.</Empty>}</Section>
    </>,
  );
}
