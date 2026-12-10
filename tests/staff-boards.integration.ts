/**
 * Staff dashboard reads (dissertation §9): scale-house board, drawer state, price grid, seller search.
 *   npm run test:integration -- tests/staff-boards.integration.ts
 */
import './db-guard'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { keystoneContext } from '../features/keystone/context'
import { ROLE_FLAGS } from '../features/keystone/access'

const run = randomUUID().slice(0, 6).toUpperCase()
const prisma: any = (keystoneContext as any).prisma

async function staff(flags: Record<string, boolean>, yardIds: string[]) {
  const role = await prisma.role.create({ data: { name: `Board ${run} ${randomUUID().slice(0, 6)}`, ...flags } })
  const user = await prisma.user.create({ data: { name: `Cashier ${run}`, email: `board-${randomUUID().slice(0, 8)}@yard.example.com`, password: 'x'.repeat(60), roleId: role.id } })
  return keystoneContext.withSession({ itemId: user.id, listKey: 'User', data: { name: user.name, email: user.email, yards: yardIds.map((id) => ({ id })), role: { id: role.id, name: role.name, ...flags } } })
}
async function gql(context: any, query: string, variables: any = {}) {
  const res = await context.graphql.raw({ query, variables })
  if (res.errors?.length) throw new Error(res.errors.map((e: any) => `${e.extensions?.code || ''} ${e.message}`).join('; '))
  return JSON.parse(JSON.stringify(res.data))
}

test('scale-house board, drawer, price grid and seller search follow real records and the yard', async () => {
  const code = `B${run.slice(0, 4)}`
  const yard = await prisma.yard.create({ data: { name: `Board Yard ${run}`, code, slug: `board-${run.toLowerCase()}`, status: 'active', timezone: 'America/New_York', payoutMethods: ['cash', 'check'] } })
  const other = await prisma.yard.create({ data: { name: `Other Yard ${run}`, code: `O${run.slice(0, 4)}`, slug: `other-${run.toLowerCase()}`, status: 'active' } })
  const list = await prisma.priceList.create({ data: { name: `Board ${run}`, kind: 'board', yardId: yard.id, isActive: true } })
  await prisma.yard.update({ where: { id: yard.id }, data: { boardPriceListId: list.id } })
  const mat = await prisma.material.create({ data: { name: `Insulated Wire ${run}`, slug: `wire-${run.toLowerCase()}`, code: `IW${run}`, defaultUnit: 'lb', isActive: true } })
  const owner = await staff(Object.fromEntries(ROLE_FLAGS.map((f) => [f, true])), [yard.id])
  const clerk = await staff({ canAccessDashboard: true, canManageTickets: true, canPaySellers: true }, [yard.id])
  const outsider = await staff({ canAccessDashboard: true, canManageTickets: true, canPaySellers: true }, [other.id])

  const publish = `mutation($l: ID!, $e: [PublishPriceInput!]!) { publishPrices(priceListId: $l, entries: $e) { count } }`
  await gql(owner, publish, { l: list.id, e: [{ materialId: mat.id, unitPrice: '1.10' }] })
  await gql(owner, publish, { l: list.id, e: [{ materialId: mat.id, unitPrice: '1.25' }] })
  const grid = (await gql(clerk, `query($l: ID!) { priceBoardGrid(priceListId: $l) { name rows { materialId unitPrice previousPrice change } } }`, { l: list.id })).priceBoardGrid
  const row = grid.rows.find((r: any) => r.materialId === mat.id)
  assert.deepEqual([row.unitPrice, row.previousPrice, row.change], ['1.25', '1.1', '0.15'])

  const seller = await prisma.seller.create({ data: { firstName: 'Lorraine', lastName: `Okafor${run}`, searchName: `lorraine okafor${run.toLowerCase()}`, phone: '(614) 555-0177', dateOfBirth: new Date('1979-08-14'), status: 'active' } })
  await prisma.identityDocument.create({ data: { sellerId: seller.id, kind: 'drivers_license', number: `OH${run}42`, numberNormalized: `OH${run}42`, expiresOn: new Date(Date.now() + 300 * 86_400_000), frontImage_id: `id-${run}`, frontImage_extension: 'jpg', isCurrent: true } })
  await prisma.vehicle.create({ data: { sellerId: seller.id, plate: `JK${run.slice(0, 3)}-4`, plateRegion: 'OH' } })
  const search = `query($q: String!) { searchSellers(q: $q) { id matchedOn idLast4 plates } }`
  for (const [q, why] of [[`okafor${run}`, 'name'], [`oh${run}42`, 'id_number'], ['6145550177', 'phone'], [`jk ${run.slice(0, 3)}4`, 'plate']]) {
    const hits = (await gql(clerk, search, { q })).searchSellers
    const hit = hits.find((h: any) => h.id === seller.id)
    assert.ok(hit, `found by ${why}`)
    assert.ok(hit.matchedOn.includes(why), `${why} in ${hit.matchedOn}`)
  }

  // One open ticket with a line, then complete it so it shows under Ready to pay.
  const open = (await gql(clerk, `mutation($d: OpenTicketInput!) { openTicket(data: $d) { id } }`, { d: { yardId: yard.id, sellerId: seller.id, vehiclePlate: `JK${run.slice(0, 3)}4` } })).openTicket
  let board = (await gql(clerk, `query($y: ID!) { scaleHouseBoard(yardId: $y) { weighing { ticketId } readyToComplete { ticketId missing { code } } readyToPay { payoutId } } }`, { y: yard.id })).scaleHouseBoard
  assert.ok(board.weighing.some((t: any) => t.ticketId === open.id))
  await gql(clerk, `mutation($d: TicketLineInput!) { addTicketLine(data: $d) { id } }`, { d: { ticketId: open.id, materialId: mat.id, grossWeight: '100', tareWeight: '0' } })
  board = (await gql(clerk, `query($y: ID!) { scaleHouseBoard(yardId: $y) { weighing { ticketId } readyToComplete { ticketId missing { code } } readyToPay { payoutId amountCents } } }`, { y: yard.id })).scaleHouseBoard
  const card = board.readyToComplete.find((t: any) => t.ticketId === open.id)
  assert.ok(card && card.missing.length > 0, 'shows what is missing before completion')
  for (const kind of ['material_photo', 'signature']) await prisma.ticketAttachment.create({ data: { ticketId: open.id, kind, image_id: `${kind}-${run}`, image_extension: 'jpg', image_filesize: 1000 } })
  await gql(clerk, `mutation($t: ID!) { completeTicket(ticketId: $t) { id } }`, { t: open.id })
  board = (await gql(clerk, `query($y: ID!) { scaleHouseBoard(yardId: $y) { readyToComplete { ticketId } readyToPay { payoutId amountCents } } }`, { y: yard.id })).scaleHouseBoard
  assert.ok(!board.readyToComplete.some((t: any) => t.ticketId === open.id))
  assert.ok(board.readyToPay.some((p: any) => p.amountCents === 12500))

  const drawer = await prisma.cashDrawer.create({ data: { name: `Counter ${run}`, yardId: yard.id, isActive: true } })
  await gql(clerk, `mutation($d: ID!) { openDrawerSession(drawerId: $d, openingFloatCents: 20000) { id } }`, { d: drawer.id })
  const state = (await gql(clerk, `query($y: ID!) { drawerState(yardId: $y) { drawers { drawerId session { isMine expectedCents totals { kind amountCents } } } } }`, { y: yard.id })).drawerState
  const mine = state.drawers.find((d: any) => d.drawerId === drawer.id)
  assert.equal(mine.session.isMine, true)
  assert.equal(mine.session.expectedCents, 20000)

  await assert.rejects(gql(outsider, `query($y: ID!) { scaleHouseBoard(yardId: $y) { yardId } }`, { y: yard.id }), /yard/)
  await assert.rejects(gql(outsider, `query($y: ID!) { drawerState(yardId: $y) { yardId } }`, { y: yard.id }), /yard/)
  await assert.rejects(gql(outsider, `query($l: ID!) { priceBoardGrid(priceListId: $l) { name } }`, { l: list.id }), /yard/)
  await assert.rejects(gql(keystoneContext, `query { searchSellers(q: "okafor") { id } }`), /Staff only/)

  // Collect queue: open and part-paid fee tickets at this yard, oldest first; paid, void, sale and other-yard invoices stay out.
  const feeTicket = async (yardId: string, n: number) => prisma.scaleTicket.create({ data: { yardId, number: 9000 + n, direction: 'inbound', status: 'completed', sellerId: seller.id, totalCents: -2500, completedAt: new Date() } })
  const inv = async (ticketId: string, data: any, ago: number) => prisma.invoice.create({ data: { number: Math.floor(Math.random() * 1e9), sellerId: seller.id, ticketId, kind: 'fee_ticket', status: 'open', subtotalCents: 2500, totalCents: 2500, createdAt: new Date(Date.now() - ago * 60_000), ...data } })
  const [f1, f2, f3, f4, f5] = await Promise.all([1, 2, 3, 4].map((n) => feeTicket(yard.id, n)).concat([feeTicket(other.id, 5)]))
  const newer = await inv(f1.id, {}, 5)
  const older = await inv(f2.id, { status: 'partially_paid', paidCents: 1000 }, 30)
  await inv(f3.id, { status: 'paid', paidCents: 2500 }, 60)
  await inv(f4.id, { status: 'void' }, 60)
  await inv(f4.id, { kind: 'sale' }, 60)
  await inv(f5.id, {}, 90)
  const cashier = await staff({ canAccessDashboard: true, canPaySellers: true, canManageCashDrawers: true }, [yard.id])
  const queue = (await gql(cashier, `query($y: ID!) { collectQueue(yardId: $y) { invoiceId ticketId ticketNumber sellerName totalCents paidCents balanceCents } }`, { y: yard.id })).collectQueue
  assert.deepEqual(queue.map((q: any) => [q.invoiceId, q.ticketId, q.paidCents, q.balanceCents]), [[older.id, f2.id, 1000, 1500], [newer.id, f1.id, 0, 2500]])
  assert.equal(queue[0].ticketNumber, `${code}-I-009002`)
  assert.equal(queue[0].sellerName, `Lorraine Okafor${run}`)
  await assert.rejects(gql(outsider, `query($y: ID!) { collectQueue(yardId: $y) { invoiceId } }`, { y: yard.id }), /yard/)
  const grader = await staff({ canAccessDashboard: true, canGradeTickets: true }, [yard.id])
  await assert.rejects(gql(grader, `query($y: ID!) { collectQueue(yardId: $y) { invoiceId } }`, { y: yard.id }), /cannot see/)
})

test('staff desks: loading list, job board, driver list, stock review and the yard numbers follow real records and the yard', async () => {
  const code = `D${run.slice(0, 4)}`
  const yard = await prisma.yard.create({ data: { name: `Desk Yard ${run}`, code, slug: `desk-${run.toLowerCase()}`, status: 'active', timezone: 'America/New_York' } })
  const other = await prisma.yard.create({ data: { name: `Desk Other ${run}`, code: `E${run.slice(0, 4)}`, slug: `desk-other-${run.toLowerCase()}`, status: 'active' } })
  const mat = await prisma.material.create({ data: { name: `Heavy Melt ${run}`, slug: `hm-${run.toLowerCase()}`, code: `HM${run}`, defaultUnit: 'lb', isActive: true } })
  const mill = await prisma.account.create({ data: { name: `Mill ${run}`, slug: `mill-${run.toLowerCase()}`, status: 'active', isBuyer: true } })
  const owner = await staff(Object.fromEntries(ROLE_FLAGS.map((f) => [f, true])), [yard.id])
  const outsider = await staff(Object.fromEntries(ROLE_FLAGS.filter((f) => f !== 'canManageSettings').map((f) => [f, true])), [other.id])
  const driver = await staff({ canAccessDashboard: true, canDriveJobs: true }, [yard.id])
  const otherDriver = await staff({ canAccessDashboard: true, canDriveJobs: true }, [other.id])
  const scale = await staff({ canAccessDashboard: true, canManageTickets: true }, [yard.id])

  // Loading list: only scheduled shipments on live orders at this yard.
  const order = await prisma.salesOrder.create({ data: { number: Math.floor(Math.random() * 1e9), yardId: yard.id, accountId: mill.id, status: 'confirmed', lines: { create: [{ materialId: mat.id, materialName: mat.name, weight: '40000', unitPrice: '0.14' }] } } })
  const ship = (data: any) => prisma.shipment.create({ data: { number: Math.floor(Math.random() * 1e9), orderId: order.id, status: 'scheduled', carrier: 'Valley Freight', truckPlate: 'PNV4410', ...data } })
  const due = await ship({})
  await ship({ status: 'loaded' })
  await ship({ status: 'cancelled' })
  const load = (await gql(scale, `query($y: ID!) { shipmentsToLoad(yardId: $y) { shipmentId orderNumber buyerName carrier truckPlate materials } }`, { y: yard.id })).shipmentsToLoad
  assert.deepEqual(load.map((l: any) => [l.shipmentId, l.orderNumber, l.buyerName, l.carrier, l.truckPlate]), [[due.id, order.number, mill.name, 'Valley Freight', 'PNV4410']])
  assert.match(load[0].materials[0], new RegExp(`Heavy Melt ${run} 40000`))
  await assert.rejects(gql(outsider, `query($y: ID!) { shipmentsToLoad(yardId: $y) { shipmentId } }`, { y: yard.id }), /yard/)
  await assert.rejects(gql(driver, `query($y: ID!) { shipmentsToLoad(yardId: $y) { shipmentId } }`, { y: yard.id }))

  // Drivers who can be given a job here, and each driver's own list.
  await prisma.user.update({ where: { id: driver.session.itemId }, data: { yards: { connect: { id: yard.id } } } })
  await prisma.user.update({ where: { id: otherDriver.session.itemId }, data: { yards: { connect: { id: other.id } } } })
  const names = (await gql(owner, `query($y: ID!) { dispatchDrivers(yardId: $y) { id } }`, { y: yard.id })).dispatchDrivers.map((d: any) => d.id)
  assert.ok(names.includes(driver.session.itemId) && !names.includes(otherDriver.session.itemId))
  const site = await prisma.serviceSite.create({ data: { accountId: mill.id, name: 'Dock 2', addressLine1: '410 Furnace Rd', city: 'Youngstown', region: 'OH', postalCode: '44502', contactName: 'Luis Ortega', contactPhone: '330-555-0144' } })
  const job = (data: any) => prisma.dispatchJob.create({ data: { number: Math.floor(Math.random() * 1e9), yardId: yard.id, kind: 'deliver', status: 'assigned', scheduledDate: new Date(), siteId: site.id, ...data } })
  const mine = await job({ driverId: driver.session.itemId })
  const unassigned = await job({ status: 'planned' })
  const old = await job({ driverId: driver.session.itemId, status: 'completed', completedAt: new Date(Date.now() - 20 * 86_400_000) })
  const fields = `jobId status driverId address contact`
  const board = (await gql(owner, `query($y: ID!) { dispatchJobBoard(yardId: $y) { ${fields} } }`, { y: yard.id })).dispatchJobBoard
  assert.deepEqual(board.map((j: any) => j.jobId).sort(), [mine.id, unassigned.id].sort(), 'a job finished three weeks ago is off the board')
  assert.equal(board.find((j: any) => j.jobId === mine.id).address, '410 Furnace Rd, Youngstown, OH, 44502')
  assert.equal(board.find((j: any) => j.jobId === mine.id).contact, 'Luis Ortega · 330-555-0144')
  const own = (await gql(driver, `query { myDispatchJobs { ${fields} } }`)).myDispatchJobs
  assert.deepEqual(own.map((j: any) => j.jobId), [mine.id])
  assert.deepEqual((await gql(otherDriver, `query { myDispatchJobs { jobId } }`)).myDispatchJobs, [])
  await assert.rejects(gql(driver, `query($y: ID!) { dispatchJobBoard(yardId: $y) { jobId } }`, { y: yard.id }))
  await assert.rejects(gql(outsider, `query($y: ID!) { dispatchJobBoard(yardId: $y) { jobId } }`, { y: yard.id }), /yard/)
  assert.ok(old.id)

  // Stock movements flagged for review leave the queue once someone has reviewed them.
  const move = (key: string, needsReview: boolean) => prisma.inventoryMovement.create({ data: { yardId: yard.id, materialId: mat.id, kind: 'adjust', weightDelta: '-900', weightAfter: '100', needsReview, reason: 'Stock count', referenceKey: `${key}-${run}`, occurredAt: new Date() } })
  const flagged = await move('flag', true)
  const seen = await move('seen', true)
  await move('plain', false)
  await prisma.auditEvent.create({ data: { eventType: 'inventory.reviewed', aggregateType: 'InventoryMovement', aggregateId: seen.id } })
  const review = (await gql(owner, `query($y: ID!) { inventoryReviewQueue(yardId: $y) { movementId materialName weightDelta reason } }`, { y: yard.id })).inventoryReviewQueue
  assert.deepEqual(review.map((r: any) => [r.movementId, r.materialName, Number(r.weightDelta), r.reason]), [[flagged.id, mat.name, -900, 'Stock count']])
  await assert.rejects(gql(scale, `query($y: ID!) { inventoryReviewQueue(yardId: $y) { movementId } }`, { y: yard.id }))

  // Numbers: bought and shipped by material, paid out and collected by method, for the yard's local days.
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date())
  const ticket = (data: any, line: any) => prisma.scaleTicket.create({ data: { yardId: yard.id, number: Math.floor(Math.random() * 1e6), status: 'completed', completedAt: new Date(), ...data, lines: { create: [{ materialId: mat.id, materialName: mat.name, ...line }] } } })
  const buy1 = await ticket({ direction: 'inbound', totalCents: 12000 }, { payWeight: '1000', amountCents: 12000 })
  await ticket({ direction: 'inbound', totalCents: 6000 }, { payWeight: '500', amountCents: 6000 })
  const sale = await ticket({ direction: 'outbound', totalCents: 56000 }, { payWeight: '4000', amountCents: 56000 })
  await ticket({ direction: 'inbound', totalCents: 99900, completedAt: new Date(Date.now() - 3 * 86_400_000) }, { payWeight: '9', amountCents: 99900 })
  await prisma.scaleTicket.create({ data: { yardId: other.id, number: 1, direction: 'inbound', status: 'completed', completedAt: new Date(), totalCents: 77700 } })
  await prisma.payout.create({ data: { ticketId: buy1.id, amountCents: 12000, method: 'cash', status: 'paid', paidAt: new Date() } })
  const invoice = await prisma.invoice.create({ data: { number: Math.floor(Math.random() * 1e9), accountId: mill.id, ticketId: sale.id, kind: 'sale', status: 'paid', subtotalCents: 56000, totalCents: 56000, paidCents: 56000 } })
  await prisma.payment.create({ data: { invoiceId: invoice.id, amountCents: 56000, method: 'wire', status: 'succeeded', receivedAt: new Date() } })
  const q = `query($y: ID!, $f: String!, $t: String!) { yardNumbers(yardId: $y, from: $f, to: $t) { inboundTickets inboundCents outboundTickets outboundCents bought { label count weight cents } shipped { label weight cents } paidOut { label count cents } collected { label cents } } }`
  const n = (await gql(owner, q, { y: yard.id, f: today, t: today })).yardNumbers
  assert.deepEqual([n.inboundTickets, n.inboundCents, n.outboundTickets, n.outboundCents], [2, 18000, 1, 56000])
  assert.deepEqual(n.bought.map((r: any) => [r.label, r.count, Number(r.weight), r.cents]), [[mat.name, 2, 1500, 18000]])
  assert.deepEqual(n.shipped.map((r: any) => [r.label, Number(r.weight), r.cents]), [[mat.name, 4000, 56000]])
  assert.deepEqual(n.paidOut, [{ label: 'cash', count: 1, cents: 12000 }])
  assert.deepEqual(n.collected, [{ label: 'wire', cents: 56000 }])
  await assert.rejects(gql(owner, q, { y: yard.id, f: '2024-01-01', t: today }), /up to 400 days/)
  await assert.rejects(gql(owner, q, { y: yard.id, f: 'yesterday', t: today }), /up to 400 days/)
  await assert.rejects(gql(outsider, q, { y: yard.id, f: today, t: today }), /yard/)
  await assert.rejects(gql(scale, q, { y: yard.id, f: today, t: today }))
})

test.after(async () => { await prisma.$disconnect() })
