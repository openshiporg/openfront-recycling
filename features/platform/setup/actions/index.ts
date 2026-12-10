'use server';

import { revalidatePath } from 'next/cache';
import { platformRequest } from '@/features/platform/lib/platformRequest';
import { bad, flag, need, rows, text, type Fields } from '@/features/platform/lib/act';

export type SetupState = {
  businessSettings: { name: string | null; legalName: string | null; weightUnit: string | null; timezone: string | null; supportEmail: string | null; supportPhone: string | null; onboardingStatus: string | null } | null;
  yardsCount: number; materialsCount: number; rolesCount: number; containersCount: number; priceListsCount: number;
};

export async function getSetup() {
  return platformRequest<SetupState>(`
    query Setup {
      businessSettings { name legalName weightUnit timezone supportEmail supportPhone onboardingStatus }
      yardsCount materialsCount rolesCount containersCount priceListsCount
    }`);
}

/** Runs onboarding. Every step is safe to run again, so a retry after a dropped connection adds nothing twice. */
export async function runSetupAction(f: Fields) {
  const name = need(f.name, 120);
  const yardName = need(f.yardName, 120);
  if (name.length < 2) return bad('Enter the business name.');
  if (yardName.length < 2) return bad('Enter the yard name.');
  const methods = ['cash', 'check', 'transfer'].filter((m) => flag(f[`pay_${m}`]));
  if (!methods.length) return bad('Choose at least one way to pay sellers.');
  const scales = ['truck', 'floor', 'bench'].filter((m) => flag(f[`scale_${m}`]));
  const yard = (y: Record<string, string>) => ({
    name: need(y.name, 120), code: need(y.code, 8).toUpperCase(), addressLine1: need(y.addressLine1, 160), city: need(y.city, 80), region: need(y.region, 40), postalCode: need(y.postalCode, 20),
    country: 'US', phone: need(y.phone, 40), payoutMethods: methods, scaleTypes: scales.length ? scales : ['truck', 'floor'], acceptsPublic: true,
  });
  const more = rows(f.moreYards).filter((y) => need(y.name));
  if (more.some((y) => !need(y.code))) return bad('Give each extra yard a short code, for example WEST.');
  const data = {
    template: need(f.template) === 'community_centre' ? 'community_centre' : 'scrap_yard',
    rulesTemplate: need(f.rulesTemplate) || 'general',
    cardProvider: flag(f.cards) ? 'stripe' : 'none',
    business: { name, legalName: need(f.legalName, 160), weightUnit: need(f.weightUnit) === 'kg' ? 'kg' : 'lb', currencyCode: 'USD', timezone: need(f.timezone, 60) || 'America/New_York', supportEmail: need(f.supportEmail, 254), supportPhone: need(f.supportPhone, 40), ein: need(f.ein, 20) },
    yard: yard({ name: yardName, code: need(f.yardCode, 8) || 'MAIN', addressLine1: need(f.addressLine1, 160), city: need(f.city, 80), region: need(f.region, 40), postalCode: need(f.postalCode, 20), phone: need(f.supportPhone, 40) }),
    additionalYards: more.map(yard),
  };
  const r = await platformRequest<{ runOnboarding: { id: string; yards: number; materials: number; pricesPublished: number; roles: number; containers: number } | null }>(
    `mutation Setup($data: RunOnboardingInput!, $key: String) { runOnboarding(data: $data, idempotencyKey: $key) { id yards materials pricesPublished roles containers } }`, { data, key: text(f.idempotencyKey, 200) });
  if (!r.ok) return r;
  revalidatePath('/dashboard', 'layout');
  return { ok: true as const, data: r.data.runOnboarding };
}
