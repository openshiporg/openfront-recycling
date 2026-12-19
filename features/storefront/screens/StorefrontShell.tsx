import type { ReactNode } from 'react';
import { getBusiness, getYards } from '../lib/data/public';
import { getViewer } from '../lib/data/seller';
import { todayStatus } from '../lib/format';
import { YardShell } from '../components/YardShell';

export async function StorefrontShell({ children }: { children: ReactNode }) {
  const [businessR, yardsR, viewerR] = await Promise.all([getBusiness(), getYards(), getViewer()]);
  const business = businessR.ok ? businessR.data : null;
  const viewer = viewerR.ok ? viewerR.data : null;
  const account = viewer ? { href: viewer.isStaff ? '/dashboard' : '/account', label: viewer.isStaff ? 'Dashboard' : 'My account' } : { href: '/account/sign-in', label: 'Sign in' };
  const yards = (yardsR.ok ? yardsR.data : []).map((y) => ({
    name: y.name, slug: y.slug, acceptsPublic: y.acceptsPublic, phone: y.phone, email: y.email,
    addressLine1: y.addressLine1, addressLine2: y.addressLine2, city: y.city, region: y.region,
    postalCode: y.postalCode, hours: y.hours, today: todayStatus(y.hours, y.timezone, y.closures),
  }));
  return <YardShell business={business} yards={yards} account={account}>{children}</YardShell>;
}
