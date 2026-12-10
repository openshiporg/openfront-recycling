'use server';

import { platformRequest } from '@/features/platform/lib/platformRequest';
import { act, bad, flag, need, text, type Fields } from '@/features/platform/lib/act';
import type { AlertRow, AuditRow, DnbRow, HoldRow, LookupRow, ReportRow } from '../types';

const PATHS = ['/dashboard/platform/compliance', '/dashboard/platform/cashier', '/dashboard/platform/inventory'];

export async function getHolds(yardId: string, closed: boolean) {
  // Holds whose time is up are released first, so the list never shows material that is free to sell as still held.
  return platformRequest<{ releaseDueHolds: number; holdTags: HoldRow[] }>(`
    query Holds($yardId: ID!, $status: [String!]!) {
      releaseDueHolds(yardId: $yardId)
      holdTags(where: { yard: { id: { equals: $yardId } }, status: { in: $status } }, orderBy: [{ releaseAt: asc }], take: 300) {
        id kind status weight releaseAt releasedAt releaseReason caseNumber agency createdAt material { name } ticket { id displayNumber seller { firstName lastName } } releasedBy { name }
      }
    }`, { yardId, status: closed ? ['released', 'seized', 'cancelled'] : ['held', 'police_hold'] });
}

export async function getDoNotBuy(search: string, inactive: boolean) {
  const q = search.trim();
  const where = { isActive: { equals: !inactive }, ...(q ? { OR: [{ lastName: { contains: q, mode: 'insensitive' } }, { firstName: { contains: q, mode: 'insensitive' } }, { idNumber: { contains: q, mode: 'insensitive' } }, { plate: { contains: q, mode: 'insensitive' } }] } : {}) };
  return platformRequest<{ doNotBuyEntries: DnbRow[]; doNotBuyEntriesCount: number }>(`
    query Dnb($where: DoNotBuyEntryWhereInput!) {
      doNotBuyEntries(where: $where, orderBy: [{ createdAt: desc }], take: 200) { id firstName lastName dateOfBirth idNumber plate source reason expiresOn isActive createdAt addedBy { name } }
      doNotBuyEntriesCount(where: $where)
    }`, { where });
}

export async function getAlerts() {
  return platformRequest<{ theftAlerts: AlertRow[]; materials: Array<{ id: string; name: string }> }>(`
    query Alerts {
      theftAlerts(orderBy: [{ reportedOn: desc }], take: 200) { id title description keywords agency contact reportedOn expiresOn isActive materials { id name } }
      materials(where: { isActive: { equals: true } }, orderBy: [{ name: asc }], take: 500) { id name }
    }`);
}

export async function getReports(yardId: string) {
  return platformRequest<{ complianceReports: ReportRow[] }>(`
    query Reports($yardId: ID!) { complianceReports(where: { yard: { id: { equals: $yardId } } }, orderBy: [{ reportDate: desc }], take: 120) { id reportDate status ticketCount submittedAt submissionNote createdAt generatedBy { name } submittedBy { name } } }`, { yardId });
}

export async function getReportCsv(reportId: string) {
  const r = await platformRequest<{ complianceReportCsv: string | null }>(`query Csv($id: ID!) { complianceReportCsv(reportId: $id) }`, { id: reportId });
  return r.ok ? { ok: true as const, csv: r.data.complianceReportCsv || '' } : r;
}

export async function lookup(input: { name?: string; idNumber?: string; plate?: string; materialId?: string; from?: string; to?: string }) {
  const day = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
  const next = (v?: string) => { const d = day(v); if (!d) return undefined; const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString(); };
  return platformRequest<{ policeLookup: LookupRow[]; materials: Array<{ id: string; name: string }> }>(`
    query Lookup($name: String, $idNumber: String, $plate: String, $materialId: ID, $from: String, $to: String) {
      policeLookup(name: $name, idNumber: $idNumber, plate: $plate, materialId: $materialId, from: $from, to: $to) {
        id displayNumber status completedAt vehiclePlate vehiclePlateRegion totalCents yard { name } seller { id firstName lastName } lines { materialName netWeight unit }
      }
      materials(where: { isActive: { equals: true } }, orderBy: [{ name: asc }], take: 500) { id name }
    }`, { name: text(input.name, 120), idNumber: text(input.idNumber, 60), plate: text(input.plate, 20), materialId: text(input.materialId), from: day(input.from) ? `${day(input.from)}T00:00:00Z` : undefined, to: next(input.to) });
}

export async function getMaterialChoices() {
  return platformRequest<{ materials: Array<{ id: string; name: string }> }>(`query M { materials(where: { isActive: { equals: true } }, orderBy: [{ name: asc }], take: 500) { id name } }`);
}

export async function getAudit(page: number) {
  return platformRequest<{ auditEvents: AuditRow[]; auditEventsCount: number }>(`
    query Audit($take: Int!, $skip: Int!) { auditEvents(orderBy: [{ occurredAt: desc }], take: $take, skip: $skip) { id eventType aggregateType reason occurredAt after actor { name } yard { name } } auditEventsCount }`, { take: 100, skip: (page - 1) * 100 });
}

export async function releaseHoldAction(f: Fields) {
  const reason = need(f.reason, 500);
  if (reason.length < 3) return bad('Give a reason.');
  return act(`mutation Release($id: ID!, $reason: String!, $case: String, $key: String) { releaseHoldTag(holdTagId: $id, reason: $reason, caseNumber: $case, idempotencyKey: $key) { id } }`, { id: need(f.holdTagId), reason, case: text(f.caseNumber, 80), key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function policeHoldAction(f: Fields) {
  const reason = need(f.reason, 500);
  const agency = need(f.agency, 120);
  if (!agency || reason.length < 3) return bad('Enter the agency and the reason.');
  if (!f.holdTagId && !f.ticketId) return bad('Choose the hold or the ticket.');
  return act(`mutation PoliceHold($id: ID, $ticket: ID, $agency: String!, $case: String, $reason: String!, $key: String) { placePoliceHold(holdTagId: $id, ticketId: $ticket, agency: $agency, caseNumber: $case, reason: $reason, idempotencyKey: $key) { id } }`, { id: text(f.holdTagId), ticket: text(f.ticketId), agency, case: text(f.caseNumber, 80), reason, key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function seizeAction(f: Fields) {
  const reason = need(f.reason, 500);
  const caseNumber = need(f.caseNumber, 80);
  if (!caseNumber) return bad('Enter the case number.');
  if (reason.length < 3) return bad('Give a reason.');
  return act(`mutation Seize($id: ID!, $case: String!, $reason: String!, $key: String) { seizeHoldTag(holdTagId: $id, caseNumber: $case, reason: $reason, idempotencyKey: $key) { id } }`, { id: need(f.holdTagId), case: caseNumber, reason, key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function generateReportAction(f: Fields) {
  const date = need(f.reportDate);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return bad('Choose the day.');
  return act(`mutation Generate($yardId: ID!, $date: String!) { generateComplianceReport(yardId: $yardId, reportDate: $date) { id } }`, { yardId: need(f.yardId), date }, PATHS);
}
export async function markSubmittedAction(f: Fields) {
  return act(`mutation Submitted($id: ID!, $note: String) { markComplianceReportSubmitted(reportId: $id, note: $note) { id } }`, { id: need(f.reportId), note: text(f.note, 500) }, PATHS);
}
export async function importDoNotBuyAction(csv: string, source: string) {
  if (!csv.trim()) return bad('Choose a CSV file.');
  if (csv.length > 2_000_000) return bad('That file is too large. Import at most 5,000 rows at a time.');
  const r = await platformRequest<{ importDoNotBuyList: { created: number; skipped: number; errors: string[] } }>(`mutation Import($csv: String!, $source: String) { importDoNotBuyList(csv: $csv, source: $source) { created skipped errors } }`, { csv, source: need(source) || 'state_list' });
  if (!r.ok) return r;
  const { revalidatePath } = await import('next/cache');
  revalidatePath(PATHS[0]);
  return { ok: true as const, data: r.data.importDoNotBuyList };
}
export async function addDoNotBuyAction(f: Fields) {
  const lastName = need(f.lastName, 80);
  const idNumber = need(f.idNumber, 60);
  const plate = need(f.plate, 20).toUpperCase();
  const dob = /^\d{4}-\d{2}-\d{2}$/.test(need(f.dateOfBirth)) ? `${need(f.dateOfBirth)}T00:00:00.000Z` : null;
  if (!(lastName && (dob || idNumber)) && !plate && !idNumber) return bad('Enter a name with a date of birth, an ID number or a plate.');
  if (need(f.reason, 500).length < 3) return bad('Give the reason.');
  const expires = /^\d{4}-\d{2}-\d{2}$/.test(need(f.expiresOn)) ? `${need(f.expiresOn)}T00:00:00.000Z` : null;
  return act(`mutation AddDnb($data: DoNotBuyEntryCreateInput!) { createDoNotBuyEntry(data: $data) { id } }`, { data: { firstName: need(f.firstName, 80), lastName, dateOfBirth: dob, idNumber, plate, source: need(f.source) || 'yard', reason: need(f.reason, 500), expiresOn: expires, isActive: true } }, PATHS);
}
export async function setDoNotBuyActiveAction(f: Fields) {
  return act(`mutation SetDnb($id: ID!, $active: Boolean!) { updateDoNotBuyEntry(where: { id: $id }, data: { isActive: $active }) { id } }`, { id: need(f.entryId), active: flag(f.active) }, PATHS);
}
export async function saveAlertAction(f: Fields) {
  const title = need(f.title, 160);
  if (title.length < 3) return bad('Give the alert a title.');
  const expires = /^\d{4}-\d{2}-\d{2}$/.test(need(f.expiresOn)) ? `${need(f.expiresOn)}T00:00:00.000Z` : null;
  return act(`mutation AddAlert($data: TheftAlertCreateInput!) { createTheftAlert(data: $data) { id } }`, { data: { title, description: need(f.description, 2000), keywords: need(f.keywords, 300), agency: need(f.agency, 120), contact: need(f.contact, 160), expiresOn: expires, isActive: true, ...(f.materialId ? { materials: { connect: [{ id: f.materialId }] } } : {}) } }, [...PATHS, '/dashboard/platform/scale-house']);
}
export async function setAlertActiveAction(f: Fields) {
  return act(`mutation SetAlert($id: ID!, $active: Boolean!) { updateTheftAlert(where: { id: $id }, data: { isActive: $active }) { id } }`, { id: need(f.alertId), active: flag(f.active) }, PATHS);
}
