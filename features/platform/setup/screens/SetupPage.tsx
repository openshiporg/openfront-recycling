import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { Notice, PageHeader, PillLink, Readouts, Restricted, Section, Track } from '@/features/platform/lib/ui';
import { getStaffContext } from '@/features/platform/lib/staff';
import { CommandDialog, type CommandField } from '@/features/platform/lib/CommandDialog';
import { getSetup, runSetupAction } from '../actions';

const ZONES = ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu'].map((z) => ({ value: z, label: z.split('/')[1].replace('_', ' ') }));
const FIELDS: CommandField[] = [
  { name: 'template', label: 'Kind of business', type: 'select', required: true, defaultValue: 'scrap_yard', options: [{ value: 'scrap_yard', label: 'Scrap yard (buys metal from the public and trades)' }, { value: 'community_centre', label: 'Community recycling centre (non-profit)' }] },
  { name: 'name', label: 'Business name', required: true },
  { name: 'legalName', label: 'Legal name', help: 'As it appears on checks and receipts.' },
  { name: 'ein', label: 'EIN', help: 'Needed on donation receipts if you are a non-profit.' },
  { name: 'supportEmail', label: 'Office email' },
  { name: 'supportPhone', label: 'Office phone' },
  { name: 'timezone', label: 'Time zone', type: 'select', required: true, defaultValue: 'America/New_York', options: ZONES },
  { name: 'weightUnit', label: 'You weigh in', type: 'select', required: true, defaultValue: 'lb', options: [{ value: 'lb', label: 'Pounds' }, { value: 'kg', label: 'Kilograms' }] },
  { name: 'rulesTemplate', label: 'Buying rules to start from', type: 'select', required: true, defaultValue: 'general', help: 'ID, photo, hold and payment rules for buying from the public. Check them against your state and local law, then adjust them under Materials.', options: [{ value: 'general', label: 'Standard rules' }, { value: 'ohio', label: 'Ohio' }, { value: 'florida', label: 'Florida' }, { value: 'custom', label: 'Our own rules (fewest requirements)' }] },
  { name: 'yardName', label: 'First yard: name', required: true, placeholder: 'Main yard' },
  { name: 'yardCode', label: 'First yard: short code', defaultValue: 'MAIN', help: 'Up to 8 letters or digits. It starts every ticket number, for example MAIN-I-000001.' },
  { name: 'addressLine1', label: 'Street address' },
  { name: 'city', label: 'City' },
  { name: 'region', label: 'State', placeholder: 'OH' },
  { name: 'postalCode', label: 'ZIP code' },
  { name: 'scale_truck', label: 'The yard has a truck scale', type: 'checkbox', defaultValue: 'true' },
  { name: 'scale_floor', label: 'The yard has a floor scale', type: 'checkbox', defaultValue: 'true' },
  { name: 'scale_bench', label: 'The yard has a bench scale', type: 'checkbox' },
  { name: 'pay_cash', label: 'Pay sellers in cash', type: 'checkbox', defaultValue: 'true' },
  { name: 'pay_check', label: 'Pay sellers by check', type: 'checkbox', defaultValue: 'true' },
  { name: 'pay_transfer', label: 'Pay sellers by bank transfer', type: 'checkbox' },
  { name: 'cards', label: 'Take card payments from customers through Stripe', type: 'checkbox', defaultValue: 'true', help: 'Needs your Stripe keys on the server (STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET).' },
  { name: 'moreYards', label: 'More yards', type: 'rows', addLabel: 'Add another yard', columns: [{ name: 'name', label: 'Name', required: true }, { name: 'code', label: 'Short code', required: true }, { name: 'addressLine1', label: 'Street address' }, { name: 'city', label: 'City' }, { name: 'region', label: 'State' }, { name: 'postalCode', label: 'ZIP code' }] },
];

export async function SetupPage() {
  const breadcrumbs = [{ type: 'link' as const, label: 'Dashboard', href: '/dashboard' }, { type: 'page' as const, label: 'Set up' }];
  const shell = (body: React.ReactNode) => <PageContainer title="Set up" breadcrumbs={breadcrumbs}><div className="flex max-w-4xl flex-col gap-6 p-4 md:p-6">{body}</div></PageContainer>;
  const ctx = await getStaffContext();
  if (!ctx.ok) return shell(<Notice tone="alert">{ctx.error}</Notice>);
  if (!ctx.role.canManageOnboarding) return shell(<Restricted>Your role doesn’t include setting up the business.</Restricted>);
  const r = await getSetup();
  if (!r.ok) return shell(<Notice tone="alert">{r.error}</Notice>);
  const s = r.data;
  const b = s.businessSettings;
  const done = b?.onboardingStatus === 'completed';
  const partial = b?.onboardingStatus === 'in_progress';
  const fields = FIELDS.map((f) => (f.name === 'name' && b?.name ? { ...f, defaultValue: b.name } : f.name === 'legalName' && b?.legalName ? { ...f, defaultValue: b.legalName } : f.name === 'supportEmail' && b?.supportEmail ? { ...f, defaultValue: b.supportEmail } : f.name === 'supportPhone' && b?.supportPhone ? { ...f, defaultValue: b.supportPhone } : f));

  return shell(
    <>
      <PageHeader title={done ? 'The business is set up' : 'Set up the business'} tone={done ? 'live' : 'wait'} meta={done ? b?.name : 'One form. It takes about five minutes.'} />
      {done ? (
        <>
          <Readouts items={[{ label: 'Yards', value: s.yardsCount, tone: 'live' }, { label: 'Materials', value: s.materialsCount }, { label: 'Price lists', value: s.priceListsCount }, { label: 'Staff roles', value: s.rolesCount }, { label: 'Containers', value: s.containersCount }]} />
          <Section title="What to do next">
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              <li>Check today’s buying prices, then publish any changes.</li>
              <li>Check the buying rules for each material against your state and local law.</li>
              <li>Add your staff and give each one a role and a yard.</li>
              <li>Open a cash drawer and weigh the first load.</li>
            </ol>
            <Track wrap className="mt-4">
              <PillLink variant="primary" href="/dashboard/platform/pricing">Prices</PillLink>
              <PillLink href="/dashboard/platform/materials">Materials and rules</PillLink>
              <PillLink href="/dashboard/users">Staff</PillLink>
              <PillLink href="/dashboard/platform/scale-house">Scale house</PillLink>
            </Track>
          </Section>
        </>
      ) : (
        <Section title="What this sets up">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Your business details and your yards, each with its scales and a cash drawer.</li>
            <li>The usual materials and grades for your kind of business, with starting buying prices you can change.</li>
            <li>Buying rules: what ID, photos, holds and payment methods each material needs.</li>
            <li>Staff roles: owner, yard manager, scale operator, grader, cashier, trader, dispatcher, driver, compliance officer and accountant.</li>
            <li>A starting set of containers and trucks for pickups.</li>
          </ul>
          {partial ? <Notice className="mt-4">Setup was started but did not finish. Run it again with the same details; nothing is added twice.</Notice> : null}
          <div className="mt-4">
            <CommandDialog label={partial ? 'Finish setting up' : 'Set up the business'} variant="primary" size="md" title="Set up the business" fields={fields} action={runSetupAction} moneyScope="setup" submitLabel="Set up" doneNote="Done." description="You can change every one of these later." />
          </div>
        </Section>
      )}
    </>,
  );
}
