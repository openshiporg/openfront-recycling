'use server';

import { platformRequest } from '@/features/platform/lib/platformRequest';
import { act, bad, decimal, dollars, flag, need, rows, text, type Fields } from '@/features/platform/lib/act';
import type { BalanceRow, MaterialChoice, MovementRow, ReviewRow, RunRow, TransferRow, UnitRow } from '../types';

const PATHS = ['/dashboard/platform/inventory', '/dashboard/platform/sales'];
const PER_PAGE = 100;

export async function getStock(yardId: string, canReview: boolean) {
  const r = await platformRequest<{ inventoryBalances: BalanceRow[]; materials: MaterialChoice[]; inventoryReviewQueue?: ReviewRow[] }>(`
    query Stock($yardId: ID!) {
      inventoryBalances(where: { yard: { id: { equals: $yardId } } }, take: 1000) { id onHandWeight reservedWeight heldWeight availableWeight averageCostPerUnit totalCostCents material { id name code defaultUnit } }
      materials(where: { isActive: { equals: true } }, orderBy: [{ name: asc }], take: 500) { id name defaultUnit }
      ${canReview ? 'inventoryReviewQueue(yardId: $yardId) { movementId materialName kind weightDelta weightAfter reason occurredAt }' : ''}
    }`, { yardId });
  return r;
}

export async function getMovements(yardId: string, page: number, materialId?: string) {
  const where = { yard: { id: { equals: yardId } }, ...(materialId ? { material: { id: { equals: materialId } } } : {}) };
  return platformRequest<{ inventoryMovements: MovementRow[]; inventoryMovementsCount: number }>(`
    query Movements($where: InventoryMovementWhereInput!, $take: Int!, $skip: Int!) {
      inventoryMovements(where: $where, orderBy: [{ occurredAt: desc }], take: $take, skip: $skip) { id kind weightDelta weightAfter costDeltaCents reason needsReview occurredAt material { name } ticket { id displayNumber } unit { tagNumber } createdBy { name } }
      inventoryMovementsCount(where: $where)
    }`, { where, take: PER_PAGE, skip: (page - 1) * PER_PAGE });
}

export async function getUnits(yardId: string, gone: boolean) {
  return platformRequest<{ inventoryUnits: UnitRow[] }>(`
    query Units($yardId: ID!, $status: [String!]!) {
      inventoryUnits(where: { yard: { id: { equals: $yardId } }, status: { in: $status } }, orderBy: [{ tagNumber: desc }], take: 500) { id tagNumber form weight location status costCents material { id name } shipment { number } listing { title } }
    }`, { yardId, status: gone ? ['shipped', 'consumed'] : ['available', 'held', 'allocated'] });
}

export async function getWork(yardId: string) {
  return platformRequest<{ processingRuns: RunRow[]; yardTransfers: TransferRow[] }>(`
    query Work($yardId: ID!) {
      processingRuns(where: { yard: { id: { equals: $yardId } } }, orderBy: [{ postedAt: desc }], take: 50) { id kind status inputs outputs lossWeight processingCostCents postedAt notes operator { name } }
      yardTransfers(where: { OR: [{ fromYard: { id: { equals: $yardId } } }, { toYard: { id: { equals: $yardId } } }] }, orderBy: [{ sentAt: desc }], take: 50) { id status lines unitsCount sentAt receivedAt fromYard { id name } toYard { id name } sentBy { name } }
    }`, { yardId });
}

export async function adjustAction(f: Fields) {
  const counted = decimal(f.counted);
  const onHand = decimal(f.onHand) || '0';
  if (!f.materialId) return bad('Choose the material.');
  if (counted === undefined || Number(counted) < 0) return bad('Enter the weight you counted.');
  const delta = (Math.round(Number(counted) * 100) - Math.round(Number(onHand) * 100)) / 100;
  if (!delta) return bad('The count matches the books; nothing to correct.');
  if (need(f.reason, 500).length < 3) return bad('Give the reason for the correction.');
  return act(`mutation Adjust($yardId: ID!, $materialId: ID!, $delta: String!, $reason: String!, $key: String!) { adjustInventory(yardId: $yardId, materialId: $materialId, weightDelta: $delta, reason: $reason, idempotencyKey: $key) { id } }`,
    { yardId: need(f.yardId), materialId: f.materialId, delta: delta.toFixed(2), reason: need(f.reason, 500), key: need(f.idempotencyKey) }, PATHS);
}
export async function regradeAction(f: Fields) {
  const weight = decimal(f.weight);
  if (!f.fromMaterialId || !f.toMaterialId) return bad('Choose both materials.');
  if (!weight) return bad('Enter the weight to regrade.');
  return act(`mutation Regrade($yardId: ID!, $from: ID!, $to: ID!, $weight: String!, $reason: String, $key: String!) { regradeInventory(yardId: $yardId, fromMaterialId: $from, toMaterialId: $to, weight: $weight, reason: $reason, idempotencyKey: $key) { id } }`,
    { yardId: need(f.yardId), from: f.fromMaterialId, to: f.toMaterialId, weight, reason: text(f.reason), key: need(f.idempotencyKey) }, PATHS);
}
export async function reviewAction(f: Fields) {
  return act(`mutation Review($id: ID!) { reviewInventoryMovement(movementId: $id) { id } }`, { id: need(f.movementId) }, PATHS);
}
export async function tagUnitAction(f: Fields) {
  const weight = decimal(f.weight);
  if (!f.materialId) return bad('Choose the material.');
  if (!weight) return bad('Enter the weight of the unit.');
  return act(`mutation Tag($yardId: ID!, $materialId: ID!, $weight: String!, $form: String, $location: String, $tag: String, $key: String) { createInventoryUnit(yardId: $yardId, materialId: $materialId, weight: $weight, form: $form, location: $location, tagNumber: $tag, idempotencyKey: $key) { id tagNumber } }`,
    { yardId: need(f.yardId), materialId: f.materialId, weight, form: need(f.form) || 'bale', location: text(f.location, 80), tag: text(f.tagNumber, 40), key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function moveUnitAction(f: Fields) {
  return act(`mutation MoveUnit($id: ID!, $location: String!) { updateInventoryUnit(where: { id: $id }, data: { location: $location }) { id } }`, { id: need(f.unitId), location: need(f.location, 80) }, PATHS);
}
export async function processingRunAction(f: Fields) {
  const line = (l: Record<string, string>) => ({ materialId: l.materialId, weight: decimal(l.weight), ...(l.makeUnit === 'true' ? { makeUnit: true, form: l.form || 'bale' } : {}) });
  const inputs = rows(f.inputs);
  const outputs = rows(f.outputs);
  if (!inputs.length || !outputs.length) return bad('A run needs at least one material in and one out.');
  for (const l of [...inputs, ...outputs]) if (!l.materialId || !decimal(l.weight)) return bad('Every line needs a material and a weight.');
  const cost = f.cost ? dollars(f.cost) : 0;
  if (cost === null) return bad('Enter the processing cost as an amount.');
  return act(`mutation Run($yardId: ID!, $kind: String!, $inputs: [RunLineInput!]!, $outputs: [RunLineInput!]!, $cost: Int, $notes: String, $key: String) { postProcessingRun(yardId: $yardId, kind: $kind, inputs: $inputs, outputs: $outputs, processingCostCents: $cost, notes: $notes, idempotencyKey: $key) { id } }`,
    { yardId: need(f.yardId), kind: need(f.kind) || 'other', inputs: inputs.map(line), outputs: outputs.map(line), cost, notes: text(f.notes, 1000), key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function sendTransferAction(f: Fields) {
  const lines = rows(f.lines);
  if (!f.toYardId) return bad('Choose the yard it goes to.');
  if (!lines.length) return bad('Add what is being sent.');
  for (const l of lines) if (!l.materialId || !decimal(l.weight)) return bad('Every line needs a material and a weight.');
  return act(`mutation Send($from: ID!, $to: ID!, $lines: [WeightLineInput!], $key: String) { sendYardTransfer(fromYardId: $from, toYardId: $to, lines: $lines, idempotencyKey: $key) { id } }`,
    { from: need(f.yardId), to: f.toYardId, lines: lines.map((l) => ({ materialId: l.materialId, weight: decimal(l.weight) })), key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function receiveTransferAction(f: Fields) {
  const received = Object.entries(f).filter(([k]) => k.startsWith('w:')).map(([k, v]) => ({ materialId: k.slice(2), weight: decimal(v) }));
  if (received.some((r) => r.weight === undefined || Number(r.weight) < 0)) return bad('Enter the weight received for every material (0 if none arrived).');
  return act(`mutation Receive($id: ID!, $received: [WeightLineInput!], $key: String) { receiveYardTransfer(transferId: $id, received: $received, idempotencyKey: $key) { id } }`, { id: need(f.transferId), received, key: text(f.idempotencyKey, 200) }, PATHS);
}
