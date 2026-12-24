import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildTable, emptyTable, escapeCell } from './tables.js'

const spec = (o = {}) => ({ ...emptyTable(2, 2), ...o })

test('emptyTable has rows × cols of empty strings', () => {
  const t = emptyTable(2, 3)
  assert.deepEqual(t.cells, [['', '', ''], ['', '', '']])
  assert.equal(t.header, true)
})

test('plain 2×2 table', () => {
  const out = buildTable(spec({ header: false, cells: [['a', 'b'], ['c', 'd']] }))
  assert.equal(out, '#table(\n  columns: 2,\n  [a], [b],\n  [c], [d],\n)')
})

test('header row goes in table.header and is bold', () => {
  const out = buildTable(spec({ cells: [['A', 'B'], ['1', '2']] }))
  assert.match(out, /table\.header\(\[\*A\*\], \[\*B\*\]\),/)
  assert.match(out, /\n {2}\[1\], \[2\],\n/)
})

test('colspan skips the covered cell', () => {
  const out = buildTable(spec({ header: false, cells: [['wide', 'gone'], ['c', 'd']], spans: { '0,0': { colspan: 2, rowspan: 1 } } }))
  assert.match(out, /table\.cell\(colspan: 2\)\[wide\],\n/)
  assert.ok(!out.includes('gone'))
})

test('rowspan skips the cell below', () => {
  const out = buildTable(spec({ header: false, cells: [['tall', 'b'], ['gone', 'd']], spans: { '0,0': { colspan: 1, rowspan: 2 } } }))
  assert.match(out, /table\.cell\(rowspan: 2\)\[tall\]/)
  assert.ok(!out.includes('gone'))
})

test('spans are clipped to the table and header rows never span down', () => {
  const out = buildTable(spec({ cells: [['h', 'x'], ['1', '2']], spans: { '0,1': { colspan: 5, rowspan: 3 } } }))
  assert.match(out, /table\.header\(\[\*h\*\], \[\*x\*\]\)/)
})

test('style options', () => {
  const out = buildTable(spec({ stroke: 'horizontal', headerFill: 'blue', align: 'center' }))
  assert.match(out, /align: center,/)
  assert.match(out, /stroke: \(x: none\),/)
  assert.match(out, /fill: \(x, y\) => if y == 0 \{ blue\.lighten\(70%\) \},/)
  assert.match(buildTable(spec({ stroke: 'none' })), /stroke: none,/)
})

test('caption and label wrap it in a figure', () => {
  const out = buildTable(spec({ caption: 'Results', label: 'tab:results' }))
  assert.ok(out.startsWith('#figure(\n  table('))
  assert.match(out, /caption: \[Results\],\n\) <tab:results>$/)
})

test('escapeCell keeps bold/italic but escapes code and brackets', () => {
  assert.equal(escapeCell('*b* [x] #y $z$ @r <l> \\'), '*b* \\[x\\] \\#y \\$z\\$ \\@r \\<l\\> \\\\')
})
