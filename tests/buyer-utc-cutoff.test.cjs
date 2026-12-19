// Execute the shared listing facts and the existing sales boundary without app startup.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const ts = require('typescript')
const read = path => require('node:fs').readFileSync(path, 'utf8')
const page = read('features/storefront/screens/MarketPages.tsx')
function compile(source, bindings = {}) {
  const result = ts.transpileModule(source, { fileName: 'facts.tsx', reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } })
  assert.deepEqual(result.diagnostics, [])
  const exports = {}
  Function('exports', 'require', ...Object.keys(bindings), result.outputText)(exports, require, ...Object.values(bindings))
  return exports
}
const format = read('features/storefront/lib/format.ts')
const { shortDate } = compile(format.slice(format.indexOf('function safeZone'), format.indexOf('export function zoneName')))
const facts = page.match(/(?:function closingTime\([^]*?)?function ListingFacts\([^]*?\n}/)[0]
const { ListingFacts } = compile(facts + '\nexport { ListingFacts }', { shortDate, label: () => '', weight: () => '' })
const sales = read('features/keystone/commands/sales.ts')
const { closedByDate } = compile('export ' + sales.match(/function closedByDate\([^]*?\n}/)[0])
function cutoff(closesAt) {
  const tree = ListingFacts({ l: { yardName: 'Central', closesAt }, unitLabel: 'lb', cur: 'USD' })
  const row = tree.props.children.find(child => child?.props.children[0].props.children.startsWith('Clos'))
  return row?.props.children.map(cell => cell.props.children)
}
for (const [value, expected] of [
  ['2026-03-09T04:00:00.000Z', '2026-03-09 04:00:00 UTC'],
  ['2026-11-01T01:30:00-04:00', '2026-11-01 05:30:00 UTC'],
  ['2026-11-01T01:30:00-05:00', '2026-11-01 06:30:00 UTC'],
  ['2027-01-01T00:00:00.001+14:00', '2026-12-31 10:00:00.001 UTC'],
  ['2026-12-20T07:59:59Z', '2026-12-20 07:59:59 UTC'],
  ['2026-12-20T00:00:00Z', '2026-12-20 00:00:00 UTC'],
  ['2026-12-20T00:00:00.99Z', '2026-12-20 00:00:00.990 UTC'],
]) test(`exact cutoff ${value}`, () => {
  assert.deepEqual(cutoff(value), ['Closing time (exclusive)', expected])
  const ms = Date.parse(value)
  assert.equal(closedByDate({ closesAt: value }, new Date(ms - 1)), false)
  assert.equal(closedByDate({ closesAt: value }, new Date(ms)), true)
})
test('absent cutoff has no row', () => assert.equal(cutoff(null), undefined))
test('never infer a day, zone or rounded instant', () => {
  for (const value of ['invalid','2026-12-31','2026-12-31T11:00:00','2026-02-30T00:00:00Z','2026-01-01T00:00:00.0011Z']) {
    assert.equal(cutoff(value)[1], '—')
  }
})
test('both pages use the same facts and existing cutoff selection', () => {
  assert.equal(page.split('<ListingFacts l={l}').length, 3)
  const data = read('features/storefront/lib/data/market.ts')
  assert.match(data, /const LISTING = `[^`]*\bclosesAt\b/)
  assert.equal(data.split('${LISTING}').length, 3)
  assert.doesNotMatch(data, /yardTimezone/)
})
