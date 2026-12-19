// Isolated scale-house visit read and canonical ticket expiry, without app bootstrap.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const ts = require('typescript')
const read = path => readFileSync(path, 'utf8')
const command = name => read(`features/keystone/commands/${name}.ts`)
function extract(source, start, end) {
  const i = source.indexOf(start), j = source.indexOf(end, i + start.length)
  assert.ok(i >= 0 && j > i, start)
  return source.slice(i, j)
}
function compile(source, bindings = {}) {
  const result = ts.transpileModule(source, { reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } })
  assert.deepEqual(result.diagnostics, [])
  const exports = {}
  Function('exports', ...Object.keys(bindings), result.outputText)(exports, ...Object.values(bindings))
  return exports
}
const { visitExpiresAt } = compile(command('tickets').match(/export function visitExpiresAt[^]*?\n}/)[0])
const { scaleHouseBoard } = compile(extract(command('staff-boards'), 'const DAY =', 'export async function drawerState'), { visitExpiresAt })
const zones = { east: 'America/New_York', west: 'America/Los_Angeles', island: 'Pacific/Kiritimati' }
async function queue(yardId, now, rows) {
  const db = {
    yard: {findUnique: ({where}) => ({id: where.id, timezone: zones[where.id]})},
    visit: {findMany: ({where: w}) => rows.filter(r => r.yardId === w.yardId && w.status.in.includes(r.status)
      && r.plannedDate >= w.plannedDate.gte && r.plannedDate < w.plannedDate.lt)},
    scaleTicket: {findMany: ({where}) => where.visitId ? [{visitId: 'ticketed'}] : []},
    payout: {findMany: () => []},
  }
  return (await scaleHouseBoard(db, yardId, new Date(now))).checkedIn.map(v => v.visitId)
}
const visit = (id, day, yardId = 'east', status = 'booked') => ({ id, yardId, status, plannedDate: new Date(day+'T00:00:00Z') })
for (const [label, now, yesterday, today, tomorrow] of [
  ['spring before jump', '2026-03-08T06:59:59.999Z', '2026-03-07','2026-03-08','2026-03-09'],
  ['spring after jump', '2026-03-08T07:00:00Z', '2026-03-07','2026-03-08','2026-03-09'],
  ['fall first hour', '2026-11-01T05:30:00Z', '2026-10-31','2026-11-01','2026-11-02'],
  ['fall repeated hour', '2026-11-01T06:30:00Z', '2026-10-31','2026-11-01','2026-11-02'],
]) test(`queue: ${label}`, async () => {
  const rows = [visit('previous',yesterday),visit('current',today),visit('future',tomorrow),visit('ticketed',today),
    visit('cancelled',today,'east','cancelled'),visit('other',today,'west'),visit('past','2026-01-01')]
  assert.deepEqual(await queue('east',now,rows), ['previous','current'])
})
test('queue: same instant, two yard dates and no cross-yard rows', async () => {
  const now = '2026-12-31T10:00:00Z'
  const rows = [visit('old','2026-12-31'),visit('future','2027-01-01'),visit('new','2027-01-01','island')]
  assert.deepEqual(await queue('east',now,rows), ['old'])
  assert.deepEqual(await queue('island',now,rows), ['new'])
})
test('queue: existing UTC expiry for bookings only; yard midnight moves the window', async () => {
  const rows = [visit('booked','2026-03-07'),visit('arrived','2026-03-07','east','arrived'),visit('next','2026-03-09')]
  assert.deepEqual(await queue('east','2026-03-08T23:59:59.999Z',rows), ['booked','arrived'])
  assert.deepEqual(await queue('east','2026-03-09T00:00:00Z',rows), ['arrived'])
  assert.deepEqual(await queue('east','2026-03-09T04:00:00Z',rows), ['next'])
})
