import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FORMAT_TOOLS, FONTS, SIZES, COLORS, CODE_LANGS, codeBlockTool, textTool } from './format.js'

test('size tool', () => assert.deepEqual(textTool({ size: 14 }), { before: '#text(size: 14pt)[', after: ']', placeholder: 'text' }))
test('colour tool', () => assert.equal(textTool({ fill: 'red' }).before, '#text(fill: red)['))
test('font tool', () => assert.equal(textTool({ font: 'New Computer Modern' }).before, '#text(font: "New Computer Modern")['))
test('code block tool', () => assert.deepEqual(codeBlockTool('python'), { before: '\n```python\n', after: '\n```\n', placeholder: 'code' }))

test('every format tool is complete', () => {
  for (const t of FORMAT_TOOLS) {
    assert.ok(t.title && t.icon && t.group, t.title)
    assert.equal(typeof t.before, 'string')
    assert.equal(typeof t.after, 'string')
    assert.equal(typeof t.placeholder, 'string')
  }
  assert.equal(new Set(FORMAT_TOOLS.map((t) => t.title)).size, FORMAT_TOOLS.length)
})

test('option lists', () => {
  assert.equal(FONTS[0], 'Libertinus Serif')
  assert.ok(SIZES.includes(11) && COLORS.includes('blue') && CODE_LANGS.includes('python'))
})
