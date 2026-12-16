const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

// Evaluate the pinned JSX only, without importing the page or starting any service.
function compile(source, bindings) {
  const { outputText, diagnostics } = ts.transpileModule(source, {
    fileName: 'fragment.tsx', reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  })
  assert.deepEqual(diagnostics, [])
  const exports = {}
  Function('exports', 'require', ...Object.keys(bindings), outputText)(exports, name => {
    assert.equal(name, 'react/jsx-runtime')
    return require(name)
  }, ...Object.values(bindings))
  return exports.render
}

const page = fs.readFileSync('features/platform/scale-house/screens/ScaleHousePage.tsx', 'utf8')
const format = fs.readFileSync('features/platform/lib/format.ts', 'utf8')
const [timeIn] = format.match(/export function timeIn\([\s\S]*?\n\}/)
const [label] = page.match(/<p [^>]*>Visit \{v\.code[^\n]+?<\/p>/)
const render = compile(timeIn + '\nexport const render = (v, yard) => (' + label + ')', {})
function text(date, timezone) {
  return render({ code: 'A', vehiclePlate: 'XYZ', plannedDate: date }, { timezone }).props.children.join('')
}
for (const zone of ['America/New_York', 'Pacific/Kiritimati']) {
  test('planned date is a calendar label in ' + zone, () => {
    assert.equal(text('2026-11-01T00:00:00.000Z', zone), 'Visit A · XYZ · 2026-11-01')
  })
}
test('missing date preserves visit and vehicle', () => {
  assert.equal(text(null, 'UTC'), 'Visit A · XYZ')
})
