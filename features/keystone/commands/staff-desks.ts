import { hasFlag, isStaff } from '../access'
import { CommandError, requireYard } from '../lib/command'
import { startOfLocalDay } from './staff-boards'

/**
 * Staff reads for the back-office desks (dissertation §9): finance, dispatch, inventory, the outbound
 * scale and the owner's numbers. Each one checks the role flag and the yard itself and reads with
 * sudo, because the plain list queries hide rows a desk legitimately needs (a dispatcher cannot list
 * users, a scale operator cannot read sales orders, a settlement payout has no ticket yard).
 */

const db = (c: any) => c.sudo().prisma
const DAY = 86_400_000
const staffOnly = (c: any, ...flags: string[]) => {
  if (!isStaff(c.session)) throw new CommandError('Staff only.', 'FORBIDDEN')
  if (flags.length && !flags.some((f) => hasFlag(c.session, f as any))) throw new CommandError('Your role cannot see this.', 'FORBIDDEN')
}

/** Settlement payouts waiting for a check or transfer. They belong to an account, not a yard. */
export async function settlementPayouts(prisma: any) {
  const rows = await prisma.payout.findMany({
    where: { settlementId: { not: null }, status: 'ready' },
    include: { account: { select: { id: true, name: true } }, settlement: { select: { id: true, number: true } } },
    orderBy: { createdAt: 'asc' }, take: 200,
  })
  return rows.map((p: any) => ({ payoutId: p.id, settlementId: p.settlementId, settlementNumber: p.settlement?.number ?? null, accountId: p.accountId, accountName: p.account?.name || null, amountCents: p.amountCents, createdAt: p.createdAt }))
}

/** Shipments a scale operator can open an outbound ticket for. */
export async function shipmentsToLoad(prisma: any, yardId: string) {
  const rows = await prisma.shipment.findMany({
    where: { status: 'scheduled', order: { yardId, status: { in: ['confirmed', 'in_fulfilment'] } } },
    include: { order: { include: { account: { select: { name: true } }, lines: { select: { materialName: true, weight: true, shippedWeight: true } } } } },
    orderBy: [{ scheduledFor: 'asc' }, { createdAt: 'asc' }], take: 100,
  })
  return rows.map((s: any) => ({
    shipmentId: s.id, number: s.number, orderNumber: s.order?.number ?? null, buyerName: s.order?.account?.name || null, carrier: s.carrier || '', truckPlate: s.truckPlate || '', scheduledFor: s.scheduledFor,
    materials: (s.order?.lines || []).map((l: any) => `${l.materialName} ${String(l.weight)}`),
  }))
}

/** People who can be given a job at this yard. */
export async function dispatchDrivers(prisma: any, yardId: string) {
  const rows = await prisma.user.findMany({ where: { role: { canDriveJobs: true }, OR: [{ yards: { some: { id: yardId } } }, { role: { canManageSettings: true } }] }, select: { id: true, name: true }, orderBy: { name: 'asc' }, take: 200 })
  return rows.map((u: any) => ({ id: u.id, name: u.name }))
}

/** Stock movements flagged for a second look (negative stock, large corrections) that nobody has reviewed. */
export async function inventoryReviewQueue(prisma: any, yardId: string) {
  const rows = await prisma.inventoryMovement.findMany({ where: { yardId, needsReview: true }, include: { material: { select: { name: true } } }, orderBy: { occurredAt: 'desc' }, take: 200 })
  if (!rows.length) return []
  const seen = new Set((await prisma.auditEvent.findMany({ where: { eventType: 'inventory.reviewed', aggregateId: { in: rows.map((r: any) => r.id) } }, select: { aggregateId: true } })).map((e: any) => e.aggregateId))
  return rows.filter((r: any) => !seen.has(r.id)).map((r: any) => ({ movementId: r.id, materialName: r.material?.name || '', kind: r.kind, weightDelta: String(r.weightDelta), weightAfter: String(r.weightAfter), reason: r.reason || '', occurredAt: r.occurredAt }))
}

const person = (s: any) => (s ? `${s.firstName} ${s.lastName}`.trim() : null)

/** Jobs for the dispatch board (a yard) or for one driver: everything still to do, and what finished in the last week. */
export async function jobCards(prisma: any, scope: { yardId?: string; driverId?: string }, now = new Date()) {
  const rows = await prisma.dispatchJob.findMany({
    where: { ...(scope.yardId ? { yardId: scope.yardId } : {}), ...(scope.driverId ? { driverId: scope.driverId } : {}), OR: [{ status: { in: ['planned', 'assigned', 'en_route', 'on_site'] } }, { completedAt: { gte: new Date(now.getTime() - 7 * DAY) } }, { status: 'cancelled', updatedAt: { gte: new Date(now.getTime() - 7 * DAY) } }] },
    include: {
      yard: { select: { name: true, timezone: true } }, driver: { select: { id: true, name: true } }, truck: { select: { id: true, name: true, plate: true } }, dropContainer: { select: { number: true } }, pickContainer: { select: { number: true } }, site: true,
      request: { include: { account: { select: { name: true } }, seller: { select: { firstName: true, lastName: true, phone: true } }, containerType: { select: { id: true, name: true } }, site: true } },
      shipment: { include: { order: { include: { account: { select: { name: true } } } } } },
    },
    orderBy: [{ scheduledDate: 'asc' }, { sequence: 'asc' }, { number: 'asc' }], take: 300,
  })
  return rows.map((j: any) => {
    const site = j.site || j.request?.site
    return {
      jobId: j.id, number: j.number, kind: j.kind, status: j.status, scheduledDate: j.scheduledDate, sequence: j.sequence || 0, yardName: j.yard?.name || '', timezone: j.yard?.timezone || null,
      driverId: j.driver?.id || null, driverName: j.driver?.name || null, truckId: j.truck?.id || null, truckName: j.truck ? `${j.truck.name}${j.truck.plate ? ` (${j.truck.plate})` : ''}` : null,
      dropContainerNumber: j.dropContainer?.number || null, pickContainerNumber: j.pickContainer?.number || null, containerTypeId: j.request?.containerType?.id || null, containerTypeName: j.request?.containerType?.name || null,
      customerName: j.request?.account?.name || person(j.request?.seller) || j.shipment?.order?.account?.name || null, requestNumber: j.request?.number ?? null,
      address: site ? [site.addressLine1, site.addressLine2, site.city, site.region, site.postalCode].filter(Boolean).join(', ') : j.shipment?.order?.shipTo || '',
      contact: site ? [site.contactName, site.contactPhone].filter(Boolean).join(' · ') : j.request?.seller?.phone || '',
      notes: [j.request?.itemsDescription, j.request?.accessNotes || site?.accessNotes].filter(Boolean).join(' · '),
      startedAt: j.startedAt, arrivedAt: j.arrivedAt, completedAt: j.completedAt, failureReason: j.failureReason || '', driverNotes: j.driverNotes || '', signedName: j.signedName || '',
    }
  })
}

const day = (value: string) => (/^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? new Date(`${value}T12:00:00Z`) : null)

/** The yard's numbers for a range of local days: bought, paid out, shipped, collected, drawers. */
export async function yardNumbers(prisma: any, yardId: string, from: string, to: string) {
  const yard = await prisma.yard.findUnique({ where: { id: yardId } })
  if (!yard) throw new CommandError('Yard not found.', 'NOT_FOUND')
  const a = day(from)
  const b = day(to)
  if (!a || !b || b < a || b.getTime() - a.getTime() > 400 * DAY) throw new CommandError('Choose a range of up to 400 days.', 'COMMAND_REFUSED')
  const tz = yard.timezone || 'America/New_York'
  const gte = startOfLocalDay(a, tz)
  const lt = new Date(startOfLocalDay(b, tz).getTime() + DAY)
  const range = { gte, lt }
  const done = { in: ['completed', 'settled'] }
  const lines = (direction: string) => prisma.ticketLine.groupBy({ by: ['materialName'], where: { ticket: { yardId, direction, status: done, completedAt: range } }, _sum: { payWeight: true, amountCents: true }, _count: { _all: true } })
  const [bought, shipped, tickets, voided, paid, collected, drawers] = await Promise.all([
    lines('inbound'), lines('outbound'),
    prisma.scaleTicket.groupBy({ by: ['direction'], where: { yardId, status: done, completedAt: range }, _count: { _all: true }, _sum: { totalCents: true } }),
    prisma.scaleTicket.count({ where: { yardId, status: 'voided', updatedAt: range } }),
    prisma.payout.groupBy({ by: ['method'], where: { status: 'paid', paidAt: range, ticket: { yardId } }, _count: { _all: true }, _sum: { amountCents: true } }),
    prisma.payment.groupBy({ by: ['method'], where: { status: 'succeeded', receivedAt: range, invoice: { OR: [{ ticket: { yardId } }, { shipment: { order: { yardId } } }, { serviceRequest: { yardId } }] } }, _count: { _all: true }, _sum: { amountCents: true } }),
    prisma.cashDrawerSession.aggregate({ where: { status: 'closed', closedAt: range, drawer: { yardId } }, _count: { _all: true }, _sum: { varianceCents: true } }),
  ])
  const material = (rows: any[]) => rows.map((r) => ({ label: r.materialName || 'Other', count: r._count._all, weight: String(r._sum.payWeight ?? 0), cents: r._sum.amountCents || 0 })).sort((x, y) => y.cents - x.cents)
  const method = (rows: any[]) => rows.map((r) => ({ label: r.method || 'other', count: r._count._all, weight: null, cents: r._sum.amountCents || 0 })).sort((x, y) => y.cents - x.cents)
  const of = (direction: string) => tickets.find((t: any) => t.direction === direction)
  return {
    from, to, bought: material(bought), shipped: material(shipped), paidOut: method(paid), collected: method(collected),
    inboundTickets: of('inbound')?._count._all || 0, inboundCents: of('inbound')?._sum.totalCents || 0,
    outboundTickets: of('outbound')?._count._all || 0, outboundCents: of('outbound')?._sum.totalCents || 0,
    voidedTickets: voided, drawersClosed: drawers._count._all, drawerVarianceCents: drawers._sum.varianceCents || 0,
  }
}

export const staffDeskTypeDefs = `
  type SettlementPayoutCard { payoutId: ID!, settlementId: ID, settlementNumber: Int, accountId: ID, accountName: String, amountCents: Int!, createdAt: DateTime }
  type ShipmentToLoad { shipmentId: ID!, number: Int, orderNumber: Int, buyerName: String, carrier: String!, truckPlate: String!, scheduledFor: DateTime, materials: [String!]! }
  type DispatchDriver { id: ID!, name: String! }
  type ReviewMovement { movementId: ID!, materialName: String!, kind: String!, weightDelta: String!, weightAfter: String!, reason: String!, occurredAt: DateTime }
  type JobCard { jobId: ID!, number: Int, kind: String!, status: String!, scheduledDate: DateTime, sequence: Int!, yardName: String!, timezone: String, driverId: ID, driverName: String, truckId: ID, truckName: String, dropContainerNumber: String, pickContainerNumber: String, containerTypeId: ID, containerTypeName: String, customerName: String, requestNumber: Int, address: String!, contact: String!, notes: String!, startedAt: DateTime, arrivedAt: DateTime, completedAt: DateTime, failureReason: String!, driverNotes: String!, signedName: String! }
  type NumberRow { label: String!, count: Int!, weight: String, cents: Int! }
  type YardNumbers { from: String!, to: String!, bought: [NumberRow!]!, shipped: [NumberRow!]!, paidOut: [NumberRow!]!, collected: [NumberRow!]!, inboundTickets: Int!, inboundCents: Int!, outboundTickets: Int!, outboundCents: Int!, voidedTickets: Int!, drawersClosed: Int!, drawerVarianceCents: Int! }
`
export const staffDeskQueryDefs = `
  settlementPayouts: [SettlementPayoutCard!]!
  shipmentsToLoad(yardId: ID!): [ShipmentToLoad!]!
  dispatchDrivers(yardId: ID!): [DispatchDriver!]!
  dispatchJobBoard(yardId: ID!): [JobCard!]!
  myDispatchJobs: [JobCard!]!
  inventoryReviewQueue(yardId: ID!): [ReviewMovement!]!
  yardNumbers(yardId: ID!, from: String!, to: String!): YardNumbers
`
export const staffDeskResolvers = {
  Query: {
    settlementPayouts: async (_: unknown, _a: any, c: any) => { staffOnly(c, 'canManageFinance', 'canPaySellers'); return settlementPayouts(db(c)) },
    shipmentsToLoad: async (_: unknown, { yardId }: any, c: any) => { staffOnly(c, 'canManageTickets', 'canManageSales'); requireYard(c.session, yardId); return shipmentsToLoad(db(c), yardId) },
    dispatchDrivers: async (_: unknown, { yardId }: any, c: any) => { staffOnly(c, 'canManageDispatch'); requireYard(c.session, yardId); return dispatchDrivers(db(c), yardId) },
    dispatchJobBoard: async (_: unknown, { yardId }: any, c: any) => { staffOnly(c, 'canManageDispatch'); requireYard(c.session, yardId); return jobCards(db(c), { yardId }) },
    myDispatchJobs: async (_: unknown, _a: any, c: any) => { staffOnly(c, 'canDriveJobs'); return jobCards(db(c), { driverId: c.session.itemId }) },
    inventoryReviewQueue: async (_: unknown, { yardId }: any, c: any) => { staffOnly(c, 'canApproveVariances', 'canManageInventory'); requireYard(c.session, yardId); return inventoryReviewQueue(db(c), yardId) },
    yardNumbers: async (_: unknown, { yardId, from, to }: any, c: any) => { staffOnly(c, 'canViewReports'); requireYard(c.session, yardId); return yardNumbers(db(c), yardId, from, to) },
  },
}
