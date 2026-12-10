'use server';

import { platformRequest } from '@/features/platform/lib/platformRequest';
import { act, bad, dollars, flag, need, text, type Fields } from '@/features/platform/lib/act';
import type { Choice, ContainerRow, JobCard, RequestRow, TruckRow } from '../types';

const PATHS = ['/dashboard/platform/dispatch', '/dashboard/platform/driver'];
const JOB = 'jobId number kind status scheduledDate sequence yardName timezone driverId driverName truckId truckName dropContainerNumber pickContainerNumber containerTypeId containerTypeName customerName requestNumber address contact notes startedAt arrivedAt completedAt failureReason driverNotes signedName';
const OPEN = ['requested', 'awaiting_payment', 'approved'];

export async function getDispatch(yardId: string, closed: boolean) {
  return platformRequest<{ serviceRequests: RequestRow[]; dispatchJobBoard: JobCard[]; containers: ContainerRow[]; trucks: TruckRow[]; dispatchDrivers: Choice[]; containerTypes: Choice[] }>(`
    query Dispatch($yardId: ID!, $status: [String!]!) {
      serviceRequests(where: { yard: { id: { equals: $yardId } }, status: { in: $status } }, orderBy: [{ createdAt: desc }], take: 100) {
        id number kind status feeCents quoteNote quoteAcceptedAt chargeToAccount preferredDate preferredWindow accessNotes itemsDescription decisionReason createdAt
        account { id name } seller { firstName lastName phone } site { name addressLine1 city contactName contactPhone }
        containerType { id name } container { number } material { name } job { id number status }
      }
      dispatchJobBoard(yardId: $yardId) { ${JOB} }
      containers(where: { homeYard: { id: { equals: $yardId } }, status: { not: { equals: "retired" } } }, orderBy: [{ number: asc }], take: 500) { id number status daysOnSite placedOn notes type { id name } account { id name } site { name addressLine1 city } }
      trucks(where: { yard: { id: { equals: $yardId } } }, orderBy: [{ name: asc }]) { id name plate kind isActive }
      dispatchDrivers(yardId: $yardId) { id name }
      containerTypes(orderBy: [{ name: asc }]) { id name }
    }`, { yardId, status: closed ? ['scheduled', 'completed', 'declined', 'cancelled'] : OPEN });
}

export async function getMyJobs() {
  return platformRequest<{ myDispatchJobs: JobCard[] }>(`query MyJobs { myDispatchJobs { ${JOB} } }`);
}

const noon = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T12:00:00.000Z` : '');

export async function quoteRequestAction(f: Fields) {
  const fee = dollars(f.fee);
  if (fee === null) return bad('Enter the fee (0 for free).');
  return act(`mutation Quote($id: ID!, $fee: Int!, $note: String) { quoteServiceRequest(requestId: $id, feeCents: $fee, note: $note) { id } }`, { id: need(f.requestId), fee, note: text(f.note, 1000) }, PATHS);
}
export async function approveRequestAction(f: Fields) {
  return act(`mutation Approve($id: ID!) { approveServiceRequest(requestId: $id) { id } }`, { id: need(f.requestId) }, PATHS);
}
export async function declineRequestAction(f: Fields) {
  const reason = need(f.reason, 500);
  if (reason.length < 3) return bad('Give a reason.');
  return act(`mutation Decline($id: ID!, $reason: String!) { declineServiceRequest(requestId: $id, reason: $reason) { id } }`, { id: need(f.requestId), reason }, PATHS);
}
export async function scheduleJobAction(f: Fields) {
  const date = noon(need(f.date));
  if (!date) return bad('Choose the day.');
  return act(`mutation Schedule($req: ID!, $date: String!, $driver: ID, $truck: ID, $drop: ID, $key: String) { scheduleDispatchJob(requestId: $req, scheduledDate: $date, driverId: $driver, truckId: $truck, dropContainerId: $drop, idempotencyKey: $key) { id } }`,
    { req: need(f.requestId), date, driver: text(f.driverId), truck: text(f.truckId), drop: text(f.dropContainerId), key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function assignJobAction(f: Fields) {
  if (!f.driverId && !f.truckId && !f.dropContainerId) return bad('Choose a driver, a truck or a container.');
  return act(`mutation Assign($id: ID!, $driver: ID, $truck: ID, $drop: ID) { assignDispatchJob(jobId: $id, driverId: $driver, truckId: $truck, dropContainerId: $drop) { id } }`, { id: need(f.jobId), driver: text(f.driverId), truck: text(f.truckId), drop: text(f.dropContainerId) }, PATHS);
}
export async function cancelJobAction(f: Fields) {
  const reason = need(f.reason, 500);
  if (reason.length < 3) return bad('Give a reason.');
  return act(`mutation CancelJob($id: ID!, $reason: String!) { cancelDispatchJob(jobId: $id, reason: $reason) { id } }`, { id: need(f.jobId), reason }, PATHS);
}
export async function startJobAction(f: Fields) {
  return act(`mutation Start($id: ID!) { startDispatchJob(jobId: $id) { id } }`, { id: need(f.jobId) }, PATHS);
}
export async function arriveJobAction(f: Fields) {
  return act(`mutation Arrive($id: ID!) { arriveDispatchJob(jobId: $id) { id } }`, { id: need(f.jobId) }, PATHS);
}
export async function completeJobAction(f: Fields) {
  return act(`mutation Complete($id: ID!, $drop: String, $pick: String, $name: String, $notes: String) { completeDispatchJob(jobId: $id, dropContainerNumber: $drop, pickContainerNumber: $pick, signedName: $name, driverNotes: $notes) { id } }`,
    { id: need(f.jobId), drop: text(f.dropContainerNumber, 40), pick: text(f.pickContainerNumber, 40), name: text(f.signedName, 120), notes: text(f.driverNotes, 1000) }, PATHS);
}
export async function failJobAction(f: Fields) {
  const reason = need(f.reason, 500);
  if (reason.length < 3) return bad('Say why the job failed.');
  return act(`mutation Fail($id: ID!, $reason: String!, $dry: Boolean) { failDispatchJob(jobId: $id, reason: $reason, chargeDryRun: $dry) { id } }`, { id: need(f.jobId), reason, dry: flag(f.chargeDryRun) }, PATHS);
}
export async function setContainerStatusAction(f: Fields) {
  return act(`mutation ContainerStatus($id: ID!, $status: String!, $note: String) { setContainerStatus(containerId: $id, status: $status, note: $note) { id } }`, { id: need(f.containerId), status: need(f.status), note: text(f.note, 500) }, PATHS);
}
export async function addContainerAction(f: Fields) {
  const number = need(f.number, 40);
  if (!number) return bad('Enter the container number.');
  if (!f.typeId) return bad('Choose the container type.');
  return act(`mutation AddContainer($data: ContainerCreateInput!) { createContainer(data: $data) { id } }`, { data: { number, type: { connect: { id: f.typeId } }, homeYard: { connect: { id: need(f.yardId) } }, notes: text(f.notes, 500) || '' } }, PATHS);
}
export async function saveTruckAction(f: Fields) {
  const name = need(f.name, 80);
  if (!name) return bad('Name the truck.');
  const data = { name, plate: (text(f.plate, 20) || '').toUpperCase(), kind: need(f.kind) || 'roll_off' };
  if (f.truckId) return act(`mutation Truck($id: ID!, $data: TruckUpdateInput!) { updateTruck(where: { id: $id }, data: $data) { id } }`, { id: f.truckId, data: { ...data, isActive: flag(f.isActive) } }, PATHS);
  return act(`mutation AddTruck($data: TruckCreateInput!) { createTruck(data: $data) { id } }`, { data: { ...data, yard: { connect: { id: need(f.yardId) } } } }, PATHS);
}
export async function accrueRentalsAction() {
  return act(`mutation Accrue { accrueContainerRentals { days } }`, {}, [...PATHS, '/dashboard/platform/accounts']);
}
