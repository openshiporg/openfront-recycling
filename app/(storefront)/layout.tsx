import type { Metadata } from 'next';
import { getBusiness } from '@/features/storefront/lib/data/public';
import '@/features/storefront/styles/storefront.css';
import '@/features/storefront/styles/looproom.css';

export async function generateMetadata(): Promise<Metadata> {
  const r = await getBusiness();
  const b = r.ok ? r.data : null;
  const name = b?.name || 'Scrap yard';
  return {
    title: { default: name, template: `%s · ${name}` },
    description: b?.about || `Today's scrap prices, accepted materials, hours and online check-in for ${name}.`,
    icons: b?.logoUrl ? { icon: b.logoUrl } : { icon: '/favicon.svg' },
  };
}

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
