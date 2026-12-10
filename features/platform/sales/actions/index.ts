'use server';

import { revalidatePath } from 'next/cache';
import { platformRequest } from '@/features/platform/lib/platformRequest';
import { act, bad, decimal, dollars, flag, need, rows, text, type Fields } from '@/features/platform/lib/act';
import type { Choice, ClaimRow, ListingRow, OfferRow, OrderRow } from '../types';

const PATHS = ['/dashboard/platform/sales', '/dashboard/platform/inventory', '/dashboard/platform/scale-house', '/dashboard/platform/finance'];

export async function getSales(yardId: string, closed: boolean) {
  return platformRequest<{ listings: ListingRow[]; offers: OfferRow[]; salesOrders: OrderRow[]; claims: ClaimRow[]; accounts: Choice[]; materials: Array<Choice & { defaultUnit: string }> }>(`
    query Sales($yardId: ID!, $listing: [String!]!, $offer: [String!]!, $order: [String!]!, $claim: [String!]!, $onRoad: [String!]!) {
      listings(where: { yard: { id: { equals: $yardId } }, status: { in: $listing } }, orderBy: [{ updatedAt: desc }], take: 100) {
        id title status form estimatedWeight availableWeight askUnitPrice unit allowOffers buyNow minimumWeight terms closesAt offersCount material { id name }
      }
      offers(where: { listing: { yard: { id: { equals: $yardId } } }, status: { in: $offer } }, orderBy: [{ createdAt: desc }], take: 100) {
        id status weight unitPrice unit message counterUnitPrice counterWeight counterMessage decisionReason expiresAt createdAt
        listing { id title askUnitPrice availableWeight } account { id name } contact { name } salesOrder { id number }
      }
      salesOrders(where: { yard: { id: { equals: $yardId } }, OR: [{ status: { in: $order } }, { status: { equals: "closed" }, shipments: { some: { status: { in: $onRoad } } } }] }, orderBy: [{ createdAt: desc }], take: 100) {
        id number status paymentTerms netDays weightBasis shipTo buyerReference shipWindowStart shipWindowEnd cancelReason createdAt account { id name }
        lines { id materialName weight unit unitPrice shippedWeight }
        shipments(orderBy: [{ number: asc }]) { id number status carrier driverName truckPlate bolNumber scheduledFor shippedWeight receivedWeight freightCents ticket { id number } invoice { id number status } }
      }
      claims(where: { shipment: { order: { yard: { id: { equals: $yardId } } } }, status: { in: $claim } }, orderBy: [{ createdAt: desc }], take: 100) { id kind description claimedCents creditCents status decisionReason createdAt account { id name } shipment { number order { number } } }
      accounts(where: { isBuyer: { equals: true }, status: { equals: "active" } }, orderBy: [{ name: asc }], take: 500) { id name }
      materials(where: { isActive: { equals: true } }, orderBy: [{ name: asc }], take: 500) { id name defaultUnit }
    }`, closed
    ? { yardId, listing: ['sold_out', 'closed'], offer: ['accepted', 'declined', 'withdrawn', 'expired'], order: ['closed', 'cancelled'], claim: ['accepted', 'rejected', 'withdrawn'], onRoad: [] }
    : { yardId, listing: ['draft', 'open', 'paused'], offer: ['submitted', 'countered'], order: ['draft', 'confirmed', 'in_fulfilment', 'fulfilled'], claim: ['open'], onRoad: ['released', 'loaded'] });
}

const iso = (v: string | undefined) => { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d.toISOString() : undefined; };
const KEY = `$key: String`;

export async function draftListingAction(f: Fields) {
  const weight = decimal(f.estimatedWeight);
  if (!f.materialId) return bad('Choose the material.');
  if (!weight) return bad('Enter the estimated weight.');
  if (f.askUnitPrice && !decimal(f.askUnitPrice)) return bad('Enter the asking price as a number.');
  if (f.minimumWeight && !decimal(f.minimumWeight)) return bad('Enter the minimum weight as a number.');
  const r = await platformRequest<{ draftListing: { id: string } | null }>(`mutation Draft($yardId: ID!, $materialId: ID!, $title: String!, $description: String, $form: String, $weight: String!, $ask: String, $unit: String, $offers: Boolean, $buyNow: Boolean, $min: String, $terms: String, $closes: String, ${KEY}) {
    draftListing(yardId: $yardId, materialId: $materialId, title: $title, description: $description, form: $form, estimatedWeight: $weight, askUnitPrice: $ask, unit: $unit, allowOffers: $offers, buyNow: $buyNow, minimumWeight: $min, terms: $terms, closesAt: $closes, idempotencyKey: $key) { id } }`,
    { yardId: need(f.yardId), materialId: f.materialId, title: need(f.title, 140), description: text(f.description, 2000), form: need(f.form) || 'loose', weight, ask: decimal(f.askUnitPrice), unit: need(f.unit) || 'lb', offers: flag(f.allowOffers), buyNow: flag(f.buyNow), min: decimal(f.minimumWeight), terms: need(f.terms) || 'fob_yard', closes: /^\d{4}-\d{2}-\d{2}$/.test(f.closesAt || '') ? f.closesAt : iso(f.closesAt), key: text(f.idempotencyKey, 200) });
  if (!r.ok) return r;
  // "Publish now" opens the draft in the same step, so buyers see it straight away.
  if (flag(f.publish) && r.data.draftListing) return setListingStatusAction({ listingId: r.data.draftListing.id, status: 'open' });
  PATHS.forEach((p) => revalidatePath(p));
  return { ok: true as const };
}
export async function setListingStatusAction(f: Fields) {
  return act(`mutation ListingStatus($id: ID!, $status: String!) { setListingStatus(listingId: $id, status: $status) { id status } }`, { id: need(f.listingId), status: need(f.status) }, PATHS);
}
export async function decideOfferAction(f: Fields) {
  const decision = need(f.decision);
  if (decision === 'decline' && need(f.reason, 500).length < 3) return bad('Give the buyer a reason.');
  if (decision === 'counter' && !decimal(f.counterUnitPrice) && !decimal(f.counterWeight)) return bad('Counter with a price or a weight.');
  return act(`mutation DecideOffer($id: ID!, $decision: String!, $reason: String, $price: String, $weight: String, $message: String, ${KEY}) { decideOffer(offerId: $id, decision: $decision, reason: $reason, counterUnitPrice: $price, counterWeight: $weight, counterMessage: $message, idempotencyKey: $key) { id status } }`,
    { id: need(f.offerId), decision, reason: text(f.reason), price: decimal(f.counterUnitPrice), weight: decimal(f.counterWeight), message: text(f.counterMessage, 1000), key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function createOrderAction(f: Fields) {
  if (!f.accountId) return bad('Choose the buyer.');
  const lines = rows(f.lines);
  if (!lines.length) return bad('Add at least one material.');
  for (const l of lines) if (!l.materialId || !decimal(l.weight) || !decimal(l.unitPrice)) return bad('Every line needs a material, a weight and a price.');
  return act(`mutation CreateOrder($yardId: ID!, $accountId: ID!, $lines: [SalesOrderLineInput!]!, $shipTo: String, $ref: String, $start: String, $end: String, $confirm: Boolean, ${KEY}) { createSalesOrder(yardId: $yardId, accountId: $accountId, lines: $lines, shipTo: $shipTo, buyerReference: $ref, shipWindowStart: $start, shipWindowEnd: $end, confirm: $confirm, idempotencyKey: $key) { id } }`,
    { yardId: need(f.yardId), accountId: f.accountId, lines: lines.map((l) => ({ materialId: l.materialId, weight: decimal(l.weight), unitPrice: decimal(l.unitPrice), unit: l.unit || undefined })), shipTo: text(f.shipTo, 500), ref: text(f.buyerReference, 80), start: iso(f.shipWindowStart), end: iso(f.shipWindowEnd), confirm: flag(f.confirm), key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function confirmOrderAction(f: Fields) {
  return act(`mutation ConfirmOrder($id: ID!) { confirmSalesOrder(orderId: $id) { id } }`, { id: need(f.orderId) }, PATHS);
}
export async function cancelOrderAction(f: Fields) {
  const reason = need(f.reason, 500);
  if (reason.length < 3) return bad('Give a reason.');
  return act(`mutation CancelOrder($id: ID!, $reason: String!) { cancelSalesOrder(orderId: $id, reason: $reason) { id } }`, { id: need(f.orderId), reason }, PATHS);
}
export async function fulfilOrderAction(f: Fields) {
  return act(`mutation Fulfil($id: ID!) { markSalesOrderFulfilled(orderId: $id) { id } }`, { id: need(f.orderId) }, PATHS);
}
export async function scheduleShipmentAction(f: Fields) {
  const freight = f.freight ? dollars(f.freight) : 0;
  if (freight === null) return bad('Enter the freight charge as an amount.');
  return act(`mutation Ship($id: ID!, $carrier: String, $driver: String, $plate: String, $trailer: String, $seal: String, $when: String, $freight: Int, ${KEY}) { scheduleShipment(orderId: $id, carrier: $carrier, driverName: $driver, truckPlate: $plate, trailerNumber: $trailer, sealNumber: $seal, scheduledFor: $when, freightCents: $freight, idempotencyKey: $key) { id } }`,
    { id: need(f.orderId), carrier: text(f.carrier, 120), driver: text(f.driverName, 120), plate: text(f.truckPlate, 20)?.toUpperCase(), trailer: text(f.trailerNumber, 40), seal: text(f.sealNumber, 40), when: iso(f.scheduledFor), freight, key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function cancelShipmentAction(f: Fields) {
  const reason = need(f.reason, 500);
  if (reason.length < 3) return bad('Give a reason.');
  return act(`mutation CancelShipment($id: ID!, $reason: String!) { cancelShipment(shipmentId: $id, reason: $reason) { id } }`, { id: need(f.shipmentId), reason }, PATHS);
}
export async function recordDeliveryAction(f: Fields) {
  if (f.receivedWeight && !decimal(f.receivedWeight)) return bad('Enter the received weight as a number.');
  return act(`mutation Delivered($id: ID!, $weight: String, $note: String, ${KEY}) { recordShipmentDelivery(shipmentId: $id, receivedWeight: $weight, gradeNote: $note, idempotencyKey: $key) { id } }`, { id: need(f.shipmentId), weight: decimal(f.receivedWeight), note: text(f.gradeNote, 1000), key: text(f.idempotencyKey, 200) }, PATHS);
}
export async function decideClaimAction(f: Fields) {
  const decision = need(f.decision);
  const credit = decision === 'accept' ? dollars(f.credit) : undefined;
  if (decision === 'accept' && !credit) return bad('Enter the credit amount.');
  if (decision === 'reject' && need(f.reason, 500).length < 3) return bad('Give the buyer a reason.');
  return act(`mutation DecideClaim($id: ID!, $decision: String!, $credit: Int, $reason: String, ${KEY}) { decideClaim(claimId: $id, decision: $decision, creditCents: $credit, reason: $reason, idempotencyKey: $key) { id status } }`, { id: need(f.claimId), decision, credit, reason: text(f.reason), key: text(f.idempotencyKey, 200) }, PATHS);
}
