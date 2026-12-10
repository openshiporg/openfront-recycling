import { cache } from 'react';
import { gql } from './client';

export type SharedDocument = { id: string; kind: string; title: string; body: string | null; createdAt: string | null; fileName: string | null; fileSize: number | null; fileUrl: string | null; ticketId: string | null; ticketNumber: string | null };
export type AccountDocuments = { documents: SharedDocument[]; certificatesRequested: Array<{ ticketId: string; ticketNumber: string; completedAt: string | null }> };
export const getAccountDocuments = cache(async (accountSlug: string, kind: string | null = null) => {
  const r = await gql<{ accountDocuments: AccountDocuments }>(`query($accountSlug: String!, $kind: String) { accountDocuments(accountSlug: $accountSlug, kind: $kind) { documents { id kind title body createdAt fileName fileSize fileUrl ticketId ticketNumber } certificatesRequested { ticketId ticketNumber completedAt } } }`, { accountSlug, kind });
  return r.ok ? { ok: true as const, data: r.data.accountDocuments } : r;
});
export type TeamMember = { id: string; role: string; status: string; isMe: boolean; since: string | null; name: string | null; email: string | null; phone: string | null };
export const getAccountTeam = cache(async (accountSlug: string) => {
  const r = await gql<{ accountTeam: { canManage: boolean; myContactId: string; members: TeamMember[] } }>(`query($accountSlug: String!) { accountTeam(accountSlug: $accountSlug) { canManage myContactId members { id role status isMe since name email phone } } }`, { accountSlug });
  return r.ok ? { ok: true as const, data: r.data.accountTeam } : r;
});
export type AccountVehicle = { id: string; plate: string; plateRegion: string | null; make: string | null; model: string | null; color: string | null; kind: string; storedTare: string | null; storedTareExpiresOn: string | null; tareExpired: boolean; lastTicketAt: string | null; ticketCount: number };
export const getAccountVehicles = cache(async (accountSlug: string) => {
  const r = await gql<{ accountVehicles: AccountVehicle[] }>(`query($accountSlug: String!) { accountVehicles(accountSlug: $accountSlug) { id plate plateRegion make model color kind storedTare storedTareExpiresOn tareExpired lastTicketAt ticketCount } }`, { accountSlug });
  return r.ok ? { ok: true as const, data: r.data.accountVehicles } : r;
});
